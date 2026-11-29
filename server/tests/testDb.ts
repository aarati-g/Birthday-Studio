import { newDb } from 'pg-mem';
import { runMigrations } from '../src/db/migrate.js';
import { setDbForTesting, type DatabaseClient } from '../src/db/pool.js';

export async function createInMemoryTestDb(): Promise<DatabaseClient> {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  const pgAdapter = mem.adapters.createPg();
  const pool = new pgAdapter.Pool();

  const clientWrapper: DatabaseClient = {
    query: (text, params) => pool.query(text, params),
    connect: () => pool.connect(),
    end: () => pool.end(),
  };

  setDbForTesting(clientWrapper);
  await runMigrations(clientWrapper);
  return clientWrapper;
}
