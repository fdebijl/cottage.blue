import {
  connect,
  createCottage,
  deleteMessagesBefore,
  findCottage,
  runMigrations,
  saveCottage,
  saveMessages
} from '@cottage/db';

import { createServer } from './server.ts';

const port = Number(process.env.PORT ?? 2567);

const db = connect();
await runMigrations(db);

const server = createServer({
  create: (cottage) => createCottage(db, cottage),
  find: (id) => findCottage(db, id),
  save: (id, saved) => saveCottage(db, id, saved),
  saveMessages: (messages) => saveMessages(db, messages),
  deleteMessagesBefore: (time) => deleteMessagesBefore(db, time),
  close: () => db.$client.end()
});

await server.listen(port);
console.log(`Server listening on ${port}`);
