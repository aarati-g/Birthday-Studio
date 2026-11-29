import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { resetEnvCache } from '../src/config/env.js';
import { setDbForTesting, type DatabaseClient } from '../src/db/pool.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { createAiRateLimitMiddleware, UserRateLimiter } from '../src/middleware/rateLimit.js';
import { createAiRouter } from '../src/routes/aiRoutes.js';
import { AI_CATEGORIES, buildAiPrompts } from '../src/services/aiPrompts.js';
import {
  generateAiSuggestions,
  type GeminiClientAdapter,
} from '../src/services/geminiService.js';
import { createInMemoryTestDb } from './testDb.js';

describe('Gemini AI Integration', () => {
  let db: DatabaseClient;
  let app: ReturnType<typeof createApp>;
  let authToken: string;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
    process.env.JWT_SECRET = 'test-secret-minimum-32-characters-long';
    process.env.CLIENT_ORIGIN = 'http://localhost:5173';
    process.env.GEMINI_API_KEY = 'test-gemini-key-for-unit-tests';
    process.env.GEMINI_MODEL = 'gemini-3.5-flash';
    process.env.GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
    process.env.GEMINI_TIMEOUT_MS = '5000';
    process.env.AI_RATE_LIMIT_MAX = '20';
    process.env.AI_RATE_LIMIT_WINDOW_MS = '60000';
    resetEnvCache();

    db = await createInMemoryTestDb();
    app = createApp();

    const signup = await request(app).post('/api/auth/signup').send({
      name: 'Maya',
      email: 'maya-ai@example.com',
      password: 'Password123!',
    });
    authToken = signup.body.token as string;
  });

  afterEach(async () => {
    setDbForTesting(null);
    await db.end();
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated requests to /api/ai/generate', async () => {
    const res = await request(app).post('/api/ai/generate').send({
      category: 'birthday_wishes',
      context: 'Turning 25 and loves late-night coffee.',
      tone: 'heart_touching',
      language: 'english',
      length: 'short',
    });

    expect(res.status).toBe(401);
  });

  it('validates empty and invalid inputs across categories', async () => {
    const emptyRes = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'photo_captions',
        context: '  ',
        tone: 'cute',
        language: 'english',
        length: 'short',
      });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');

    const badCategory = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'invalid_category',
        context: 'Road trip photo',
      });
    expect(badCategory.status).toBe(400);

    const shortInsideJoke = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'inside_jokes',
        context: 'funny',
        tone: 'witty',
        language: 'english',
        length: 'short',
      });
    expect(shortInsideJoke.status).toBe(400);
    expect(shortInsideJoke.body.error.details.fields.context).toMatch(/specific memory/i);
  });

  it('returns 503 AI_NOT_CONFIGURED when GEMINI_API_KEY is missing', async () => {
    process.env.GEMINI_API_KEY = '';
    resetEnvCache();

    const res = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'birthday_wishes',
        context: 'Turning 25, loves sunsets and poetry.',
        tone: 'heart_touching',
        language: 'english',
        length: 'medium',
      });

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
  });

  it('builds natural prompts and generates structured suggestions for all categories, occasions, languages, and tones', async () => {
    const scenarios = [
      { category: 'photo_captions', tone: 'cute', language: 'english', length: 'short', occasion: 'Just Because' },
      { category: 'shayari_poetry', tone: 'celebration', language: 'hindi', length: 'medium', occasion: 'Anniversary' },
      { category: 'occasion_wishes', tone: 'heart_touching', language: 'urdu', length: 'long', occasion: 'Thank You' },
      { category: 'birthday_wishes', tone: 'heart_touching', language: 'english', length: 'short', occasion: 'Birthday' },
      { category: 'inside_jokes', tone: 'witty', language: 'hinglish', length: 'short', occasion: 'Friendship' },
      { category: 'friendship_messages', tone: 'reasons_special', language: 'english', length: 'medium', occasion: 'Appreciation' },
      { category: 'song_descriptions', tone: 'nostalgic', language: 'english', length: 'medium', occasion: 'Family Love' },
    ] as const;

    expect(AI_CATEGORIES).toHaveLength(7);

    for (const s of scenarios) {
      const adapter: GeminiClientAdapter = {
        generateJson: vi.fn(async ({ systemInstruction, userPrompt }) => {
          expect(systemInstruction).toContain('Never invent personal facts');
          expect(userPrompt).toContain(s.language);
          return JSON.stringify({
            suggestions: [
              `Option A (${s.category}/${s.language}/${s.tone})`,
              `Option B (${s.category}/${s.language}/${s.tone})`,
              `Option C (${s.category}/${s.language}/${s.tone})`,
            ],
          });
        }),
      };

      const input = {
        category: s.category,
        context: 'Nickname: Captain GPS, took 3 wrong turns before reaching the beach.',
        tone: s.tone,
        language: s.language,
        length: s.length,
        recipientName: 'Aarav',
        relationship: 'Best Friend' as const,
        occasion: s.occasion,
        songTitle: 'Yellow',
        songArtist: 'Coldplay',
        count: 3,
      };

      const prompts = buildAiPrompts({
        ...input,
        emojiLevel: s.language === 'hindi' ? 'expressive' : 'subtle',
        customRelationship: 'Mentor',
      });
      if (s.occasion !== 'Birthday') {
        expect(prompts.systemInstruction).toMatch(/Do NOT say "Happy Birthday"/i);
      }
      if (s.language === 'hindi') {
        expect(prompts.systemInstruction).toMatch(/Devanagari/i);
        expect(prompts.systemInstruction).toMatch(/expressive/i);
      }
      if (s.language === 'urdu') {
        expect(prompts.systemInstruction).toMatch(/Urdu/i);
      }

      const noEmojiPrompt = buildAiPrompts({ ...input, emojiLevel: 'none' });
      expect(noEmojiPrompt.systemInstruction).toMatch(/Do NOT include any emojis/i);

      const result = await generateAiSuggestions(input, adapter);
      expect(result.suggestions).toHaveLength(3);
      expect(result.model).toBe('gemini-3.5-flash');
    }
  });

  it('handles timeouts, provider rate limits, auth failures, and invalid JSON gracefully', async () => {
    const baseInput = {
      category: 'birthday_wishes' as const,
      context: 'Celebrating 25 years of laughter.',
      tone: 'heart_touching' as const,
      language: 'english' as const,
      length: 'medium' as const,
      count: 3,
    };

    const timeoutAdapter: GeminiClientAdapter = {
      generateJson: async () => {
        const err = new Error('The operation was aborted due to timeout');
        err.name = 'AbortError';
        throw err;
      },
    };
    await expect(generateAiSuggestions(baseInput, timeoutAdapter)).rejects.toMatchObject({
      statusCode: 504,
      code: 'AI_TIMEOUT',
    });

    const quotaAdapter: GeminiClientAdapter = {
      generateJson: async () => {
        throw Object.assign(new Error('Quota exceeded'), { status: 429 });
      },
    };
    await expect(generateAiSuggestions(baseInput, quotaAdapter)).rejects.toMatchObject({
      statusCode: 429,
      code: 'AI_PROVIDER_RATE_LIMITED',
    });

    const authAdapter: GeminiClientAdapter = {
      generateJson: async () => {
        throw Object.assign(new Error('API key rejected: secret-leak-check'), { status: 403 });
      },
    };
    await expect(generateAiSuggestions(baseInput, authAdapter)).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_AUTH_ERROR',
    });

    const badJsonAdapter: GeminiClientAdapter = {
      generateJson: async () => 'not valid json',
    };
    await expect(generateAiSuggestions(baseInput, badJsonAdapter)).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_INVALID_RESPONSE',
    });

    process.env.GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite,gemma-4-26b-a4b-it';
    resetEnvCache();

    const fallbackAdapter: GeminiClientAdapter = {
      generateJson: vi
        .fn()
        .mockRejectedValueOnce(Object.assign(new Error('High demand'), { status: 503 }))
        .mockResolvedValueOnce(
          '```json\n{"suggestions":["Fallback model response!"]}\n```'
        ),
    };
    const recovered = await generateAiSuggestions(baseInput, fallbackAdapter);
    expect(recovered.model).toBe('gemini-3.1-flash-lite');
    expect(recovered.suggestions).toEqual(['Fallback model response!']);
  });

  it('enforces per-user AI rate limiting with Retry-After header', async () => {
    const strictLimiter = new UserRateLimiter(() => ({
      maxRequests: 2,
      windowMs: 60000,
    }));

    const rateApp = express();
    rateApp.use(express.json());
    rateApp.use('/api/ai', createAiRouter(createAiRateLimitMiddleware(strictLimiter)));
    rateApp.use(errorHandler);

    // Missing API key hits after rate limiter, proving rate limiter tracks requests per user
    const r1 = await request(rateApp)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'photo_captions',
        context: 'Golden hour polaroid at the pier',
      });
    const r2 = await request(rateApp)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'photo_captions',
        context: 'Golden hour polaroid at the pier',
      });
    const r3 = await request(rateApp)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        category: 'photo_captions',
        context: 'Golden hour polaroid at the pier',
      });

    expect(r1.status).not.toBe(429);
    expect(r2.status).not.toBe(429);
    expect(r3.status).toBe(429);
    expect(r3.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(r3.headers['retry-after']).toBeDefined();
  });
});
