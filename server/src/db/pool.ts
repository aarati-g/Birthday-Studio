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

export function getDb(): DatabaseClient {
  if (activePool) {
    return activePool;
  }

  const env = getEnv();
  const requiresSsl =
    env.PGSSL ||
    /sslmode=(require|verify-ca|verify-full)/i.test(env.DATABASE_URL) ||
    /\.neon\.tech/i.test(env.DATABASE_URL);

  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: requiresSsl
      ? { rejectUnauthorized: !env.PGSSL }
      : undefined,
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
