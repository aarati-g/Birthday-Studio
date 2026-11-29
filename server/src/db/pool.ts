import { newDb } from 'pg-mem';
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { getEnv } from '../config/env.js';

export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
  ): Promise<QueryResult<T>>;
}

export interface DatabaseClient extends Queryable {
  connect(): Promise<PoolClient & Queryable>;
  end(): Promise<void>;
}

let activePool: DatabaseClient | null = null;
let usingEphemeralDb = false;

export function isUsingEphemeralDb(): boolean {
  return usingEphemeralDb;
}

export function getDb(): DatabaseClient {
  if (activePool) {
    return activePool;
  }

  const env = getEnv();
  const dbUrl = env.DATABASE_URL.trim();

  if (!dbUrl) {
    console.warn(
      'DATABASE_URL is not configured yet — starting with ephemeral in-memory PostgreSQL (pg-mem).'
    );
    const mem = newDb({ autoCreateForeignKeyIndices: true });
    const pgAdapter = mem.adapters.createPg();
    const memPool = new pgAdapter.Pool();
    usingEphemeralDb = true;
    activePool = {
      query: (text, params) => memPool.query(text, params),
      connect: () => memPool.connect(),
      end: () => memPool.end(),
    };
    return activePool;
  }

  usingEphemeralDb = false;
  const requiresSsl =
    env.PGSSL ||
    /sslmode=(require|verify-ca|verify-full)/i.test(dbUrl) ||
    /\.neon\.tech/i.test(dbUrl);

  const pool = new Pool({
    connectionString: dbUrl,
    ssl: requiresSsl ? { rejectUnauthorized: !env.PGSSL } : undefined,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });

  pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err);
  });

  activePool = pool;
  return activePool;
}

export function setDbForTesting(db: DatabaseClient | null): void {
  activePool = db;
  usingEphemeralDb = Boolean(db);
}

export async function withTransaction<T>(
  fn: (client: Queryable) => Promise<T>
): Promise<T> {
  const db = getDb();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
