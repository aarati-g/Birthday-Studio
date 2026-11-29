import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { getDb } from '../db/pool.js';
import { AppError } from '../middleware/errorHandler.js';
import type { PublicUser } from '../types/domain.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date | string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function toPublicUser(row: Pick<UserRow, 'id' | 'name' | 'email' | 'created_at'>): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function signAccessToken(user: PublicUser): string {
  const env = getEnv();
  const options: SignOptions = {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ email: user.email }, env.JWT_SECRET, options);
}

export async function signupUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();

  const existing = await db.query<{ id: string }>(
    'SELECT id FROM users WHERE email = $1',
    [normalizedEmail]
  );

  if (existing.rows.length > 0) {
    throw new AppError(
      409,
      'EMAIL_ALREADY_EXISTS',
      'An account with this email already exists.'
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const id = crypto.randomUUID();

  const inserted = await db.query<UserRow>(
    `INSERT INTO users (id, name, email, password_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, password_hash, created_at`,
    [id, trimmedName, normalizedEmail, passwordHash]
  );

  const user = toPublicUser(inserted.rows[0]);
  const token = signAccessToken(user);
  return { token, user };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  const result = await db.query<UserRow>(
    'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
    [normalizedEmail]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const isPasswordValid = await bcrypt.compare(input.password, row.password_hash);
  if (!isPasswordValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const user = toPublicUser(row);
  const token = signAccessToken(user);
  return { token, user };
}
