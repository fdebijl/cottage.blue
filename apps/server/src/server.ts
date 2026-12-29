import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';

import { addRoutes, COTTAGE } from './app.ts';
import { sweepMessages } from './chat-log.ts';
import { CottageRoom, type Opening } from './cottage-room.ts';
import { Cottages } from './cottages.ts';
import type { Store } from './store.ts';

/** The largest batch of commands fits easily. Colyseus allows 4 KB by default. */
const LARGEST_MESSAGE = 32 * 1024;

/** `stopsOnSignal` saves every room and closes the process when the system asks it to stop */
export const createServer = (store: Store, { stopsOnSignal = true } = {}): Server => {
  const cottages = new Cottages(store);
  const { controller } = matchMaker;

  // Everyone comes in through our own route, which checks who they are
  controller.exposedMethods = [];
  // Colyseus lets every website call every route, including ours, and read the answers
  controller.DEFAULT_CORS_HEADERS = {} as typeof controller.DEFAULT_CORS_HEADERS;
  controller.getCorsHeaders = () => ({});

  const server = new Server({
    greet: false,
    gracefullyShutdown: stopsOnSignal,
    transport: new WebSocketTransport({ maxPayload: LARGEST_MESSAGE }),
    express: (app) => addRoutes(app, cottages)
  });

  // This replaces what a visitor brings, so the ID of the cottage has to stay out of it
  const opening: Omit<Opening, 'cottage'> = { cottages, store };

  server.define(COTTAGE, CottageRoom, opening as Opening).filterBy(['cottage']);

  const stopSweeping = sweepMessages(store);

  // Runs after every room has been saved
  server.onShutdown(async () => {
    stopSweeping();
    await store.close();
  });

  return server;
};
