import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));

export const connect = (connectionString = process.env.DATABASE_URL) => {
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  const pool = new Pool({ connectionString });
  // Without a listener, losing an idle connection would crash the process
  pool.on('error', (error) => console.error('Idle database connection failed', error));

  return drizzle(pool);
};

export type Database = ReturnType<typeof connect>;

export const runMigrations = (db: Database) => migrate(db, { migrationsFolder });
