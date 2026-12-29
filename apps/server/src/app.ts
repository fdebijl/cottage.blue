import { matchMaker } from '@colyseus/core';
import { WARDROBE } from '@cottage/art';
import { cleanName, isAvatar, PROTOCOL } from '@cottage/core';
import express, { type Application } from 'express';

import type { CottageRoom, Visit } from './cottage-room.ts';
import type { Cottages } from './cottages.ts';

/** The name of the only kind of room, for Colyseus */
export const COTTAGE = 'cottage';

/** More than enough for the largest room, filled to the brim */
const LARGEST_BODY = '64kb';

export const addRoutes = (app: Application, cottages: Cottages): void => {
  app.disable('x-powered-by');
  app.use(express.json({ limit: LARGEST_BODY }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/cottages', async (req, res) => {
    const { room } = (req.body ?? {}) as { room?: unknown };
    const deed = await cottages.create(room);

    if (deed) {
      res.status(201).json(deed);
    } else {
      res.status(400).json({ error: 'no-room' });
    }
  });

  /** The only way into a cottage. Returns a seat, which the browser then has a few seconds to connect to. */
  app.post('/api/cottages/:id/visits', async (req, res) => {
    const { id } = req.params;
    const { protocol, key, name, avatar } = (req.body ?? {}) as Record<string, unknown>;

    if (protocol !== PROTOCOL) {
      res.status(426).json({ error: 'outdated' });

      return;
    }

    if (!isAvatar(avatar, WARDROBE)) {
      res.status(400).json({ error: 'no-avatar' });

      return;
    }

    if (matchMaker.state === matchMaker.MatchMakerState.SHUTTING_DOWN) {
      res.status(503).json({ error: 'restarting' });

      return;
    }

    const admission = await cottages.greet(id, key);

    if (!admission) {
      res.status(404).json({ error: 'no-cottage' });

      return;
    }

    const { role, visitorLimit } = admission;
    // Colyseus would open a second room for the same cottage if it knew about the limit
    const [open] = await matchMaker.query<CottageRoom>({ name: COTTAGE, cottage: id });

    // Nobody can be locked out of their own home
    if (role !== 'owner' && open && open.clients >= visitorLimit) {
      res.status(409).json({ error: 'full' });

      return;
    }

    const { body, palette, hat, held } = avatar;
    const visit: Visit = { cottage: id, role, name: cleanName(name), avatar: { body, palette, hat, held } };

    res.json(await matchMaker.joinOrCreate(COTTAGE, visit));
  });
};
