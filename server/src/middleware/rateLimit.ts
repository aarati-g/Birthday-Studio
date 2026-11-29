import type { NextFunction, Response } from 'express';
import { getEnv } from '../config/env.js';
import type { AuthenticatedRequest } from './auth.js';
import { AppError } from './errorHandler.js';

interface RateWindow {
  timestamps: number[];
}

export class UserRateLimiter {
  private readonly store = new Map<string, RateWindow>();

  constructor(
    private readonly getLimits: () => { maxRequests: number; windowMs: number }
  ) {}

  public check(userKey: string, now = Date.now()): {
    allowed: boolean;
    retryAfterSeconds: number;
  } {
    const { maxRequests, windowMs } = this.getLimits();
    const cutoff = now - windowMs;
    const entry = this.store.get(userKey) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

    if (entry.timestamps.length >= maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + windowMs - now);
      this.store.set(userKey, entry);
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    entry.timestamps.push(now);
    this.store.set(userKey, entry);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  public reset(): void {
    this.store.clear();
  }
}

export const defaultAiRateLimiter = new UserRateLimiter(() => {
  const env = getEnv();
  return {
    maxRequests: env.AI_RATE_LIMIT_MAX,
    windowMs: env.AI_RATE_LIMIT_WINDOW_MS,
  };
});

export function createAiRateLimitMiddleware(limiter: UserRateLimiter = defaultAiRateLimiter) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const userKey = req.user?.id ?? req.ip ?? 'anonymous';
    const verdict = limiter.check(userKey);

    if (!verdict.allowed) {
      res.setHeader('Retry-After', String(verdict.retryAfterSeconds));
      next(
        new AppError(
          429,
          'RATE_LIMIT_EXCEEDED',
          `Too many AI requests. Please wait ${verdict.retryAfterSeconds} seconds before trying again.`
        )
      );
      return;
    }

    next();
  };
}
