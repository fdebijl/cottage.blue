import { connect, runMigrations } from '@cottage/db';

import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 2567);

const db = connect();
await runMigrations(db);

const server = createApp().listen(port, (error) => {
  if (error) {
    throw error;
  }

  console.log(`Server listening on ${port}`);
});

const shutdown = () => server.close(() => db.$client.end());

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
