import { connect, runMigrations } from './client.ts';

const db = connect();
await runMigrations(db);
await db.$client.end();
