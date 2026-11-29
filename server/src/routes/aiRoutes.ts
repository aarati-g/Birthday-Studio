import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { createAiRateLimitMiddleware } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import {
  AI_CATEGORIES,
  AI_EMOJI_LEVELS,
  AI_LANGUAGES,
  AI_LENGTHS,
  AI_TONES,
} from '../services/aiPrompts.js';
import { generateAiSuggestions } from '../services/geminiService.js';
import { OCCASIONS, RELATIONSHIPS } from '../types/domain.js';

const generateAiSchema = z
  .object({
    category: z.enum(AI_CATEGORIES, {
      errorMap: () => ({ message: 'Please select a valid AI suggestion category.' }),
    }),
    context: z
      .string()
      .trim()
      .min(3, 'Please provide at least 3 characters of context.')
      .max(1200, 'Context must be at most 1200 characters.'),
    tone: z.enum(AI_TONES).default('heartfelt'),
    language: z.enum(AI_LANGUAGES).default('english'),
    length: z.enum(AI_LENGTHS).default('medium'),
    emojiLevel: z.enum(AI_EMOJI_LEVELS).optional().default('subtle'),
    recipientName: z.string().trim().max(80).optional(),
    relationship: z.enum(RELATIONSHIPS).optional(),
    customRelationship: z.string().trim().max(60).optional().nullable(),
    occasion: z.enum(OCCASIONS).optional(),
    customOccasion: z.string().trim().max(60).optional().nullable(),
    songTitle: z.string().trim().max(120).optional(),
    songArtist: z.string().trim().max(120).optional(),
    count: z.coerce.number().int().min(1).max(5).default(3),
  })
  .superRefine((data, ctx) => {
    if (data.category === 'inside_jokes' && data.context.trim().length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['context'],
        message:
          'For inside jokes, please share a specific memory, nickname, or funny incident (at least 8 characters).',
      });
    }
  });

export function createAiRouter(rateLimitMiddleware = createAiRateLimitMiddleware()) {
  const router = Router();

  router.use(requireAuth);
  router.use(rateLimitMiddleware);

  router.post('/generate', validateBody(generateAiSchema), async (req, res, next) => {
    try {
      const result = await generateAiSuggestions(req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export const aiRouter = createAiRouter();
