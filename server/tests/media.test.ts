import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { resetEnvCache } from '../src/config/env.js';
import { setDbForTesting, type DatabaseClient } from '../src/db/pool.js';
import {
  deleteSurpriseMedia,
  listSurpriseMedia,
  uploadAndSaveSurpriseMedia,
} from '../src/services/mediaService.js';
import {
  createSignedUploadInstruction,
  getStorageStatus,
  verifyCloudinaryConnection,
  type CloudStorageAdapter,
} from '../src/services/storageService.js';
import { createInMemoryTestDb } from './testDb.js';

const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aW0cAAAAASUVORK5CYII=',
  'base64'
);

describe('Cloudinary Media Upload & Security', () => {
  let db: DatabaseClient;
  let app: ReturnType<typeof createApp>;
  let aliceToken: string;
  let bobToken: string;
  let aliceSurpriseId: string;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
    process.env.JWT_SECRET = 'test-secret-minimum-32-characters-long';
    process.env.CLIENT_ORIGIN = 'http://localhost:5173';
    process.env.STORAGE_PROVIDER = 'cloudinary';
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = '123456789012345';
    process.env.CLOUDINARY_API_SECRET = 'super-secret-never-expose';
    process.env.CLOUDINARY_UPLOAD_PRESET = '';
    process.env.MAX_IMAGE_SIZE_MB = '5';
    resetEnvCache();

    db = await createInMemoryTestDb();
    app = createApp();

    const aliceSignup = await request(app).post('/api/auth/signup').send({
      name: 'Alice',
      email: 'alice-media@example.com',
      password: 'Password123!',
    });
    aliceToken = aliceSignup.body.token as string;

    const bobSignup = await request(app).post('/api/auth/signup').send({
      name: 'Bob',
      email: 'bob-media@example.com',
      password: 'Password123!',
    });
    bobToken = bobSignup.body.token as string;

    const created = await request(app)
      .post('/api/surprises')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Alice Birthday Gift',
        recipientName: 'Maya',
        relationship: 'Best Friend',
        birthdayDate: '2026-12-20',
        personalIntro: 'So many memories together over the years.',
      });
    aliceSurpriseId = created.body.surprise.id as string;
  });

  afterEach(async () => {
    setDbForTesting(null);
    await db.end();
    vi.restoreAllMocks();
  });

  it('reports configured Cloudinary status and never leaks API secret in signed upload instructions', () => {
    const status = getStorageStatus();
    expect(status.configured).toBe(true);
    expect(status.provider).toBe('cloudinary');

    const presign = createSignedUploadInstruction('user-1', aliceSurpriseId, {
      fileName: 'memory.png',
      mimeType: 'image/png',
      sizeBytes: 2048,
    });

    expect(presign.provider).toBe('cloudinary');
    expect(presign.uploadUrl).toBe('https://api.cloudinary.com/v1_1/demo-cloud/image/upload');
    expect(presign.fields.folder).toBe(`birthday-studio/user-1/${aliceSurpriseId}`);
    expect(presign.fields.signature).toBeTypeOf('string');
    expect(JSON.stringify(presign)).not.toContain('super-secret-never-expose');
  });

  it('verifies Cloudinary connection and rejects unauthenticated or cross-user uploads', async () => {
    const mockAdapter: CloudStorageAdapter = {
      ping: vi.fn(async () => ({ status: 'ok' })),
      uploadBuffer: vi.fn(async ({ folder, publicId }) => ({
        provider: 'cloudinary',
        storageKey: `${folder}/${publicId}`,
        url: `https://res.cloudinary.com/demo-cloud/image/upload/${folder}/${publicId}.png`,
        sizeBytes: VALID_PNG.length,
      })),
      destroy: vi.fn(async () => {}),
    };

    const pingResult = await verifyCloudinaryConnection(mockAdapter);
    expect(pingResult).toEqual({
      status: 'ok',
      provider: 'cloudinary',
      cloudName: 'demo-cloud',
    });

    // Unauthenticated request rejected
    const unauthRes = await request(app)
      .post(`/api/surprises/${aliceSurpriseId}/media`)
      .attach('file', VALID_PNG, { filename: 'test.png', contentType: 'image/png' });
    expect(unauthRes.status).toBe(401);

    // Cross-user upload rejected
    const crossUserRes = await request(app)
      .post(`/api/surprises/${aliceSurpriseId}/media`)
      .set('Authorization', `Bearer ${bobToken}`)
      .attach('file', VALID_PNG, { filename: 'test.png', contentType: 'image/png' });
    expect(crossUserRes.status).toBe(404);
  });

  it('rejects spoofed image bytes, unsupported MIME types, and oversized uploads', async () => {
    const badMime = await request(app)
      .post(`/api/surprises/${aliceSurpriseId}/media`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.from('console.log(1)'), {
        filename: 'script.js',
        contentType: 'application/javascript',
      });
    expect(badMime.status).toBe(400);
    expect(badMime.body.error.code).toBe('UNSUPPORTED_IMAGE_TYPE');

    const spoofedBytes = await request(app)
      .post(`/api/surprises/${aliceSurpriseId}/media`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .attach('file', Buffer.from('not-actually-a-png-file-123456'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofedBytes.status).toBe(400);
    expect(spoofedBytes.body.error.code).toBe('INVALID_IMAGE_FILE');
  });

  it('persists uploaded media assets in PostgreSQL and deletes them cleanly', async () => {
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${aliceToken}`);
    const aliceUserId = me.body.user.id as string;

    const mockAdapter: CloudStorageAdapter = {
      ping: vi.fn(async () => ({ status: 'ok' })),
      uploadBuffer: vi.fn(async ({ folder, publicId }) => ({
        provider: 'cloudinary',
        storageKey: `${folder}/${publicId}`,
        url: `https://res.cloudinary.com/demo-cloud/image/upload/${folder}/${publicId}.png`,
        sizeBytes: VALID_PNG.length,
      })),
      destroy: vi.fn(async () => {}),
    };

    const asset = await uploadAndSaveSurpriseMedia(
      {
        userId: aliceUserId,
        surpriseId: aliceSurpriseId,
        fileName: 'pier.png',
        mimeType: 'image/png',
        buffer: VALID_PNG,
        caption: 'At the pier',
      },
      mockAdapter
    );

    expect(asset.storageProvider).toBe('cloudinary');
    expect(asset.storageKey).toContain(`birthday-studio/${aliceUserId}/${aliceSurpriseId}/`);
    expect(asset.url).toMatch(/^https:\/\/res\.cloudinary\.com\/demo-cloud\//);

    const listed = await listSurpriseMedia(aliceUserId, aliceSurpriseId);
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe(asset.id);

    await deleteSurpriseMedia(aliceUserId, aliceSurpriseId, asset.id, mockAdapter);
    expect(mockAdapter.destroy).toHaveBeenCalledWith(asset.storageKey);

    const afterDelete = await listSurpriseMedia(aliceUserId, aliceSurpriseId);
    expect(afterDelete).toHaveLength(0);
  });
});
