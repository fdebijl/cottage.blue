import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';

import { deleteMessagesBefore, saveMessages, type StoredMessage } from './chat.ts';
import { createCottage, findCottage, saveCottage } from './cottages.ts';
import { chatMessages } from './schema.ts';

const db = drizzle();

beforeAll(() => migrate(db, { migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)) }), 60_000);

describe('cottages', () => {
  it('come back as they were stored', async () => {
    const cottage = { id: 'one', ownerKeyHash: 'hash', room: { size: { width: 8, depth: 8 }, items: [{ id: 'sofa', x: 1 }] } };

    await createCottage(db, cottage);

    expect(await findCottage(db, 'one')).toEqual({ ...cottage, visitorLimit: 10, revision: 0 });
    expect(await findCottage(db, 'two')).toBeUndefined();
  });

  it('are only replaced by someone who knows the last revision', async () => {
    await createCottage(db, { id: 'busy', ownerKeyHash: 'hash', room: 'first' });

    expect(await saveCottage(db, 'busy', { room: 'second', visitorLimit: 10, revision: 0, writer: 'a' })).toBe(1);
    expect(await saveCottage(db, 'busy', { room: 'outdated', visitorLimit: 10, revision: 0, writer: 'b' })).toBeNull();
    expect(await saveCottage(db, 'busy', { room: 'third', visitorLimit: 4, revision: 1, writer: 'b' })).toBe(2);
    expect(await findCottage(db, 'busy')).toMatchObject({ room: 'third', visitorLimit: 4, revision: 2 });
    expect(await saveCottage(db, 'missing', { room: 'room', visitorLimit: 10, revision: 0, writer: 'a' })).toBeNull();
  });

  it('can be replaced by whoever saved them last, even if they never heard that it worked', async () => {
    await createCottage(db, { id: 'flaky', ownerKeyHash: 'hash', room: 'first' });
    await saveCottage(db, 'flaky', { room: 'second', visitorLimit: 10, revision: 0, writer: 'a' });

    expect(await saveCottage(db, 'flaky', { room: 'third', visitorLimit: 10, revision: 0, writer: 'a' })).toBe(2);
    await saveCottage(db, 'flaky', { room: 'fourth', visitorLimit: 10, revision: 2, writer: 'b' });
    expect(await saveCottage(db, 'flaky', { room: 'fifth', visitorLimit: 10, revision: 2, writer: 'a' })).toBeNull();
  });
});

describe('chat messages', () => {
  const message = (id: number, saidAt: string): StoredMessage => ({
    id: `00000000-0000-4000-8000-00000000000${id}`,
    cottageId: 'one',
    visitor: 'a1',
    role: 'guest',
    name: 'Ann',
    text: `Message ${id}`,
    saidAt: new Date(saidAt)
  });

  const storedTexts = async (): Promise<string[]> =>
    (await db.select({ text: chatMessages.text }).from(chatMessages).orderBy(chatMessages.saidAt)).map(({ text }) => text);

  it('are stored once, however often that is tried, and disappear when they are old', async () => {
    const [old, recent, last] = [message(1, '2026-11-01'), message(2, '2026-12-01'), message(3, '2026-12-02')];

    await saveMessages(db, [old, recent]);
    await saveMessages(db, [old, recent, last]);
    expect(await storedTexts()).toEqual(['Message 1', 'Message 2', 'Message 3']);

    await deleteMessagesBefore(db, new Date('2026-12-01'));
    expect(await storedTexts()).toEqual(['Message 2', 'Message 3']);
  });
});
