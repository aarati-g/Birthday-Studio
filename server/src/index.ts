import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { getDb } from './db/pool.js';

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const db = getDb();

  await db.query('SELECT 1');
  await runMigrations(db);

  const app = createApp();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Surprise Studio API listening on http://0.0.0.0:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Surprise Studio API:', err);
  process.exit(1);
});
