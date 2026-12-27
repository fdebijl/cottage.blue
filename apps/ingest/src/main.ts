import { createServer } from 'node:http';

import { connect, getCursor } from '@cottage/db';
import { COLLECTION_FILTER } from '@cottage/lexicon';

const port = Number(process.env.PORT ?? 2568);

const db = connect();
const cursor = await getCursor(db, 'main');
console.log(`Ready to ingest ${COLLECTION_FILTER} from ${cursor ?? 'the live tail'}`);

const health = createServer((_req, res) => {
  res.setHeader('Content-Type', 'application/json').end(JSON.stringify({ status: 'ok' }));
}).listen(port);

const shutdown = () => health.close(() => db.$client.end());

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
