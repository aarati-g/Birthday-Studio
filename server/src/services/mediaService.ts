import crypto from 'node:crypto';
import { getDb } from '../db/pool.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  deleteImageFromCloud,
  uploadImageToCloud,
  type CloudStorageAdapter,
} from './storageService.js';
import { getUserSurpriseById } from './surpriseService.js';

export interface MediaAssetRecord {
  id: string;
  surpriseId: string;
  storageProvider: string;
  storageKey: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  caption: string | null;
  createdAt: string;
}

interface MediaAssetRow {
  id: string;
  surprise_id: string;
  user_id: string;
  storage_provider: string;
  storage_key: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  caption: string | null;
  created_at: Date | string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapMediaRow(row: MediaAssetRow): MediaAssetRecord {
  return {
    id: row.id,
    surpriseId: row.surprise_id,
    storageProvider: row.storage_provider,
    storageKey: row.storage_key,
    url: row.url,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    caption: row.caption,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function listSurpriseMedia(
  userId: string,
  surpriseId: string
): Promise<MediaAssetRecord[]> {
  await getUserSurpriseById(userId, surpriseId);
  const db = getDb();

  const result = await db.query<MediaAssetRow>(
    `SELECT id, surprise_id, user_id, storage_provider, storage_key, url,
            mime_type, size_bytes, caption, created_at
     FROM media_assets
     WHERE surprise_id = $1 AND user_id = $2
     ORDER BY created_at DESC`,
    [surpriseId, userId]
  );

  return result.rows.map(mapMediaRow);
}

export async function uploadAndSaveSurpriseMedia(
  params: {
    userId: string;
    surpriseId: string;
    fileName: string;
    mimeType: string;
    buffer: Buffer;
    caption?: string;
  },
  adapter?: CloudStorageAdapter
): Promise<MediaAssetRecord> {
  await getUserSurpriseById(params.userId, params.surpriseId);

  const uploaded = await uploadImageToCloud(
    {
      userId: params.userId,
      surpriseId: params.surpriseId,
      fileName: params.fileName,
      mimeType: params.mimeType,
      buffer: params.buffer,
    },
    adapter
  );

  const db = getDb();
  const assetId = crypto.randomUUID();
  const trimmedCaption = params.caption?.trim() || null;

  const inserted = await db.query<MediaAssetRow>(
    `INSERT INTO media_assets (
      id, surprise_id, user_id, storage_provider, storage_key, url, mime_type, size_bytes, caption
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id, surprise_id, user_id, storage_provider, storage_key, url,
              mime_type, size_bytes, caption, created_at`,
    [
      assetId,
      params.surpriseId,
      params.userId,
      uploaded.provider,
      uploaded.storageKey,
      uploaded.url,
      params.mimeType,
      uploaded.sizeBytes || params.buffer.length,
      trimmedCaption,
    ]
  );

  return mapMediaRow(inserted.rows[0]);
}

export async function deleteSurpriseMedia(
  userId: string,
  surpriseId: string,
  assetId: string,
  adapter?: CloudStorageAdapter
): Promise<void> {
  await getUserSurpriseById(userId, surpriseId);
  if (!UUID_REGEX.test(assetId)) {
    throw new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.');
  }

  const db = getDb();
  const found = await db.query<MediaAssetRow>(
    `SELECT id, surprise_id, user_id, storage_provider, storage_key, url,
            mime_type, size_bytes, caption, created_at
     FROM media_assets
     WHERE id = $1 AND surprise_id = $2 AND user_id = $3`,
    [assetId, surpriseId, userId]
  );

  const row = found.rows[0];
  if (!row) {
    throw new AppError(404, 'MEDIA_NOT_FOUND', 'Media asset not found.');
  }

  if (row.storage_provider === 'cloudinary') {
    await deleteImageFromCloud(row.storage_key, adapter);
  }

  await db.query(
    'DELETE FROM media_assets WHERE id = $1 AND surprise_id = $2 AND user_id = $3',
    [assetId, surpriseId, userId]
  );
}
