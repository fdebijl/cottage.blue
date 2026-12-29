import { STARTER_ROOM, type LiveContent, type Room } from '@cottage/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Draft } from './draft.ts';
import { TestStore } from './test-store.ts';

const roomOf = (width: number): Room => ({ ...STARTER_ROOM, size: { width, depth: 8 } });
const contentOf = (width: number): LiveContent => ({ room: roomOf(width), visitorLimit: 10 });

let store: TestStore;
let draft: Draft;
let lost: number;

const savedWidth = (): unknown => (store.rows.get('home')!.room as Room).size.width;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  store = new TestStore();
  lost = 0;
  await store.create({ id: 'home', ownerKeyHash: '', room: roomOf(8) });
  draft = new Draft({
    id: 'home',
    content: contentOf(8),
    revision: 0,
    save: (saved) => store.save('home', saved),
    onLost: () => {
      lost++;
    }
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Draft', () => {
  it('saves several edits at once, but does not wait until they stop', async () => {
    for (let width = 4; width < 16; width++) {
      draft.change(contentOf(width));
      await vi.advanceTimersByTimeAsync(300);
    }

    // 3.6 seconds of edits
    expect(store.rows.get('home')!.revision).toBe(3);
    await vi.advanceTimersByTimeAsync(2000);
    expect(savedWidth()).toBe(15);
  });

  it('saves an edit that is made during a save', async () => {
    store.delay = 500;
    draft.change(contentOf(5));
    await vi.advanceTimersByTimeAsync(1200);
    draft.change(contentOf(6));
    await vi.advanceTimersByTimeAsync(5000);

    expect(savedWidth()).toBe(6);
    expect(lost).toBe(0);
  });

  it('tries again when the database is down, with the latest version', async () => {
    store.failures = 2;
    draft.change(contentOf(5));
    await vi.advanceTimersByTimeAsync(1500);
    draft.change(contentOf(6));
    await vi.advanceTimersByTimeAsync(10_000);

    expect(savedWidth()).toBe(6);
  });

  it('recognises its own save if only the answer got lost', async () => {
    store.failures = 1;
    store.losesAnswers = true;
    draft.change(contentOf(5));
    await vi.advanceTimersByTimeAsync(1500);
    draft.change(contentOf(6));
    await vi.advanceTimersByTimeAsync(10_000);

    expect(lost).toBe(0);
    expect(savedWidth()).toBe(6);
  });

  it('saves what is left when it closes, also if that takes a few attempts', async () => {
    store.failures = 2;
    draft.change(contentOf(5));

    const closing = draft.close();

    await vi.advanceTimersByTimeAsync(5000);
    await closing;
    expect(savedWidth()).toBe(5);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('gives up in time to let the server stop', async () => {
    store.failures = Infinity;
    draft.change(contentOf(5));

    const closing = draft.close();

    await vi.advanceTimersByTimeAsync(8000);
    await closing;
    expect(savedWidth()).toBe(8);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('never overwrites what another server has saved', async () => {
    store.rows.set('home', { ...store.rows.get('home')!, room: roomOf(12), revision: 1, writer: 'another server' });
    draft.change(contentOf(5));
    await vi.advanceTimersByTimeAsync(1500);
    draft.change(contentOf(6));
    await draft.close();

    expect(savedWidth()).toBe(12);
    expect(lost).toBe(1);
  });
});
