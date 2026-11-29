import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, type DatabaseClient } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(db: DatabaseClient = getDb()): Promise<string[]> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  let migrationsDir = path.join(__dirname, 'migrations');
  try {
    await fs.access(migrationsDir);
  } catch {
    migrationsDir = path.resolve(__dirname, '../../src/db/migrations');
  }
  const entries = await fs.readdir(migrationsDir);
  const sqlFiles = entries.filter((name) => name.endsWith('.sql')).sort();

  const appliedResult = await db.query<{ id: string }>('SELECT id FROM schema_migrations');
  const applied = new Set(appliedResult.rows.map((row) => row.id));
  const newlyApplied: string[] = [];

  for (const file of sqlFiles) {
    if (applied.has(file)) {
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
      await client.query('COMMIT');
      newlyApplied.push(file);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  return newlyApplied;
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCliEntry) {
  runMigrations()
    .then((applied) => {
      if (applied.length === 0) {
        console.log('Database migrations are up to date.');
      } else {
        console.log('Applied migrations:', applied.join(', '));
      }
      return getDb().end();
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
