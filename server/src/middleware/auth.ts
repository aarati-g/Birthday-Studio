import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { getDb } from '../db/pool.js';
import type { PublicUser } from '../types/domain.js';
import { AppError } from './errorHandler.js';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

interface JwtPayload {
  sub: string;
  email: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication token is missing.');
    }

    const env = getEnv();
    let payload: JwtPayload;
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
        throw new Error('Invalid token subject');
      }
      payload = {
        sub: decoded.sub,
        email: typeof decoded.email === 'string' ? decoded.email : '',
      };
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Your session has expired. Please log in again.');
    }

    const db = getDb();
    const result = await db.query<{
      id: string;
      name: string;
      email: string;
      created_at: Date | string;
    }>('SELECT id, name, email, created_at FROM users WHERE id = $1', [payload.sub]);

    const userRow = result.rows[0];
    if (!userRow) {
      throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists.');
    }

    req.user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      createdAt:
        userRow.created_at instanceof Date
          ? userRow.created_at.toISOString()
          : String(userRow.created_at),
    };

    next();
  } catch (err) {
    next(err);
  }
}
