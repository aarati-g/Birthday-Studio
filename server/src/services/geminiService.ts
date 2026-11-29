import { GoogleGenAI, Type } from '@google/genai';
import { getEnv } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { buildAiPrompts, type AiGenerateInput } from './aiPrompts.js';

export interface AiGenerationResult {
  category: AiGenerateInput['category'];
  language: AiGenerateInput['language'];
  tone: AiGenerateInput['tone'];
  length: AiGenerateInput['length'];
  model: string;
  suggestions: string[];
}

export interface GeminiClientAdapter {
  generateJson(params: {
    apiKey: string;
    model: string;
    systemInstruction: string;
    userPrompt: string;
    timeoutMs: number;
  }): Promise<string | undefined>;
}

const defaultGeminiAdapter: GeminiClientAdapter = {
  async generateJson({ apiKey, model, systemInstruction, userPrompt, timeoutMs }) {
    const ai = new GoogleGenAI({ apiKey });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.85,
          maxOutputTokens: 1400,
          abortSignal: controller.signal,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Distinct generated writing suggestions.',
              },
            },
            required: ['suggestions'],
          },
        },
      });
      return response.text;
    } finally {
      clearTimeout(timer);
    }
  },
};

function isTimeoutError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.name === 'AbortError' || /abort|timed?\s*out/i.test(err.message);
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === 'number') return status;
  }
  return undefined;
}

function mapProviderError(err: unknown): AppError {
  if (isTimeoutError(err)) {
    return new AppError(
      504,
      'AI_TIMEOUT',
      'AI suggestion generation took too long. Please try again.'
    );
  }

  const status = getErrorStatus(err);
  if (status === 429) {
    return new AppError(
      429,
      'AI_PROVIDER_RATE_LIMITED',
      'The AI service is currently busy. Please wait a moment and try again.'
    );
  }

  if (status === 503) {
    return new AppError(
      503,
      'AI_PROVIDER_UNAVAILABLE',
      'The AI model is experiencing temporary high demand. Please try again in a moment.'
    );
  }

  if (status === 401 || status === 403) {
    return new AppError(
      502,
      'AI_AUTH_ERROR',
      'Unable to authenticate with the AI service. Please check server configuration.'
    );
  }

  return new AppError(
    502,
    'AI_PROVIDER_ERROR',
    'Could not generate AI suggestions right now. Please try again shortly.'
  );
}

export async function generateAiSuggestions(
  input: AiGenerateInput,
  adapter: GeminiClientAdapter = defaultGeminiAdapter
): Promise<AiGenerationResult> {
  const env = getEnv();
  const apiKey = env.GEMINI_API_KEY.trim();

  if (!apiKey) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'AI writing assistant is not configured on the server yet.'
    );
  }

  const { systemInstruction, userPrompt } = buildAiPrompts(input);
  const fallbackList = (env.GEMINI_FALLBACK_MODEL ?? '')
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m.length > 0 && m !== env.GEMINI_MODEL);
  const candidateModels = [env.GEMINI_MODEL, ...Array.from(new Set(fallbackList))];

  let rawText: string | undefined;
  let usedModel = env.GEMINI_MODEL;
  let lastError: unknown;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const model = candidateModels[i];
    try {
      rawText = await adapter.generateJson({
        apiKey,
        model,
        systemInstruction,
        userPrompt,
        timeoutMs: env.GEMINI_TIMEOUT_MS,
      });
      usedModel = model;
      lastError = undefined;
      break;
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      const hasFallback = i < candidateModels.length - 1;
      if (
        hasFallback &&
        (status === 503 || status === 429 || status === 404 || isTimeoutError(err))
      ) {
        continue;
      }
      throw mapProviderError(err);
    }
  }

  if (lastError !== undefined) {
    throw mapProviderError(lastError);
  }

  if (!rawText || !rawText.trim()) {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'The AI service returned an empty response. Please try again.'
    );
  }

  const normalizedJsonText = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalizedJsonText);
  } catch {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'The AI service returned an unexpected format. Please try again.'
    );
  }

  const rawSuggestions =
    typeof parsed === 'object' &&
    parsed !== null &&
    'suggestions' in parsed &&
    Array.isArray((parsed as { suggestions?: unknown }).suggestions)
      ? (parsed as { suggestions: unknown[] }).suggestions
      : null;

  if (!rawSuggestions) {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'The AI service did not return structured suggestions. Please try again.'
    );
  }

  const suggestions = rawSuggestions
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, input.count);

  if (suggestions.length === 0) {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'No usable suggestions were generated. Try adding a bit more context.'
    );
  }

  return {
    category: input.category,
    language: input.language,
    tone: input.tone,
    length: input.length,
    model: usedModel,
    suggestions,
  };
}
