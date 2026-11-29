import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { resetEnvCache } from '../src/config/env.js';
import { setDbForTesting, type DatabaseClient } from '../src/db/pool.js';
import { createInMemoryTestDb } from './testDb.js';

describe('Birthday Studio API', () => {
  let db: DatabaseClient;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
    process.env.JWT_SECRET = 'test-secret-minimum-32-characters-long';
    process.env.CLIENT_ORIGIN = 'http://localhost:5173';
    process.env.STORAGE_PROVIDER = 'unconfigured';
    resetEnvCache();

    db = await createInMemoryTestDb();
    app = createApp();
  });

  afterEach(async () => {
    setDbForTesting(null);
    await db.end();
  });

  it('registers, logs in, resolves /auth/me, and handles logout', async () => {
    const signupRes = await request(app).post('/api/auth/signup').send({
      name: 'Maya Lin',
      email: 'maya@example.com',
      password: 'Password123!',
    });

    expect(signupRes.status).toBe(201);
    expect(signupRes.body.token).toBeTypeOf('string');
    expect(signupRes.body.user).toMatchObject({
      name: 'Maya Lin',
      email: 'maya@example.com',
    });

    const duplicateRes = await request(app).post('/api/auth/signup').send({
      name: 'Maya Lin',
      email: 'MAYA@example.com',
      password: 'Password123!',
    });
    expect(duplicateRes.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'maya@example.com',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'maya@example.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('maya@example.com');

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/surprises');
    expect(res.status).toBe(401);
  });

  it('creates, lists, updates, previews, publishes, and deletes surprises with strict user isolation', async () => {
    const aliceSignup = await request(app).post('/api/auth/signup').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    const bobSignup = await request(app).post('/api/auth/signup').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const aliceToken = aliceSignup.body.token as string;
    const bobToken = bobSignup.body.token as string;

    const createRes = await request(app)
      .post('/api/surprises')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Happy 25th Sam!',
        recipientName: 'Sam Rivera',
        relationship: 'Best Friend',
        occasion: 'Birthday',
        birthdayDate: '2026-12-15',
        personalIntro: 'Here is a collection of all our best chaotic memories together.',
      });

    expect(createRes.status).toBe(201);
    const created = createRes.body.surprise;
    expect(created.status).toBe('draft');
    expect(created.occasion).toBe('Birthday');
    expect(created.themePreset).toBe('sunshine-yellow');
    expect(created.language).toBe('en');
    expect(created.surpriseDate).toBe('2026-12-15');
    expect(created.sections).toHaveLength(6);

    // Also create a "Just Because" Hindi surprise with Parent relationship, custom final message, and manual theme override test
    const justBecauseRes = await request(app)
      .post('/api/surprises')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Thank You Mom',
        recipientName: 'Mom',
        relationship: 'Parent',
        occasion: 'Just Because',
        language: 'hi',
        personalIntro: 'Making you smile today for no calendar reason at all.',
        finalMessage: 'माँ, आप मेरी पूरी दुनिया हैं। ❤️',
      });
    expect(justBecauseRes.status).toBe(201);
    expect(justBecauseRes.body.surprise.occasion).toBe('Just Because');
    expect(justBecauseRes.body.surprise.language).toBe('hi');
    expect(justBecauseRes.body.surprise.themePreset).toBe('warm-family');
    expect(justBecauseRes.body.surprise.finalMessage).toBe('माँ, आप मेरी पूरी दुनिया हैं। ❤️');
    expect(justBecauseRes.body.surprise.surpriseDate).toBeNull();

    // Create a Custom Relationship + Custom Occasion surprise with manual theme override
    const customRes = await request(app)
      .post('/api/surprises')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Cheers Coach',
        recipientName: 'Coach Priya',
        relationship: 'Custom',
        customRelationship: 'Mentor',
        occasion: 'Custom Occasion',
        customOccasion: 'Championship Win',
        themePreset: 'romantic-red',
        personalIntro: 'Thank you for believing in our team every single practice.',
      });
    expect(customRes.status).toBe(201);
    expect(customRes.body.surprise.customRelationship).toBe('Mentor');
    expect(customRes.body.surprise.customOccasion).toBe('Championship Win');
    expect(customRes.body.surprise.themePreset).toBe('romantic-red');

    // Alice sees all three of her surprises on dashboard
    const aliceList = await request(app)
      .get('/api/surprises')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceList.status).toBe(200);
    expect(aliceList.body.surprises).toHaveLength(3);

    // Bob does NOT see Alice's surprise and cannot fetch, update, or delete it
    const bobList = await request(app)
      .get('/api/surprises')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.surprises).toHaveLength(0);

    const bobGet = await request(app)
      .get(`/api/surprises/${created.id}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobGet.status).toBe(404);

    const bobDelete = await request(app)
      .delete(`/api/surprises/${created.id}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobDelete.status).toBe(404);

    // Draft surprise is hidden from public link, but available to owner preview
    const draftPublic = await request(app).get(`/api/public/surprises/${created.slug}`);
    expect(draftPublic.status).toBe(404);

    const ownerPreview = await request(app)
      .get(`/api/surprises/${created.id}/preview`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(ownerPreview.status).toBe(200);
    expect(ownerPreview.body.surprise.isPreview).toBe(true);

    // Autosave section & publish
    const sectionRes = await request(app)
      .put(`/api/surprises/${created.id}/sections/dedicated_song`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        isCompleted: true,
        content: {
          songTitle: 'Golden Hour',
          artist: 'JVKE',
          musicUrl: 'https://open.spotify.com/track/example',
          dedicationNote: 'Plays in my head every road trip.',
        },
      });
    expect(sectionRes.status).toBe(200);
    expect(sectionRes.body.section.isCompleted).toBe(true);

    const publishRes = await request(app)
      .patch(`/api/surprises/${created.id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.surprise.status).toBe('published');
    expect(publishRes.body.surprise.completedSections).toBe(1);

    const livePublic = await request(app).get(`/api/public/surprises/${created.slug}`);
    expect(livePublic.status).toBe(200);
    expect(livePublic.body.surprise.isPreview).toBe(false);
    expect(livePublic.body.surprise.recipientName).toBe('Sam Rivera');
    expect(livePublic.body.surprise.userId).toBeUndefined();
    expect(livePublic.body.surprise.user_id).toBeUndefined();
    expect(livePublic.body.surprise.id).toBeUndefined();

    // Upload validation & honest storage config error
    const invalidUpload = await request(app)
      .post(`/api/surprises/${created.id}/media/presign`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        fileName: 'script.exe',
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
      });
    expect(invalidUpload.status).toBe(400);

    const unconfiguredUpload = await request(app)
      .post(`/api/surprises/${created.id}/media/presign`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        fileName: 'photo.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 2048,
      });
    expect(unconfiguredUpload.status).toBe(503);

    // Delete surprise
    const deleteRes = await request(app)
      .delete(`/api/surprises/${created.id}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(deleteRes.status).toBe(204);

    const afterDeleteList = await request(app)
      .get('/api/surprises')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(afterDeleteList.body.surprises).toHaveLength(2);
    expect(
      afterDeleteList.body.surprises.some((s: { occasion: string }) => s.occasion === 'Just Because')
    ).toBe(true);
  });
});
