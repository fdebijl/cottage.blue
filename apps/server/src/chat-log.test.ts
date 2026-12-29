import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatLog, sweepMessages } from './chat-log.ts';
import { TestStore } from './test-store.ts';

const DAY = 24 * 60 * 60 * 1000;

let store: TestStore;
let log: ChatLog;

const say = (...texts: string[]): void =>
  texts.forEach((text, index) => log.add({ number: index + 1, by: 'a1', name: 'Ann', text }, 'guest'));
const texts = (): string[] => [...store.messages.values()].map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  store = new TestStore();
  log = new ChatLog('home', store);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ChatLog', () => {
  it('writes down everything, with the time at which it was said', async () => {
    vi.setSystemTime('2027-01-01T12:00:00Z');
    say('One', 'Two');
    vi.setSystemTime('2027-01-01T12:00:05Z');
    await vi.advanceTimersByTimeAsync(1500);

    expect([...store.messages.values()]).toMatchObject([
      { cottageId: 'home', visitor: 'a1', role: 'guest', name: 'Ann', text: 'One', saidAt: new Date('2027-01-01T12:00:00Z') },
      { text: 'Two' }
    ]);
  });

  it('does not lose or repeat anything when the database is unreliable', async () => {
    store.failures = 2;
    store.losesAnswers = true;
    store.delay = 500;
    say('One');
    await vi.advanceTimersByTimeAsync(1200);
    // During the first attempt
    say('Two');
    await vi.advanceTimersByTimeAsync(20_000);

    expect(texts()).toEqual(['One', 'Two']);
  });

  it('writes down what is left when everyone has gone', async () => {
    store.failures = 1;
    say('Bye');

    const closing = log.close();

    await vi.advanceTimersByTimeAsync(3000);
    await closing;
    expect(texts()).toEqual(['Bye']);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('sweepMessages', () => {
  it('deletes messages after 30 days, and no sooner', async () => {
    say('Old');
    await vi.advanceTimersByTimeAsync(1500);
    expect(texts()).toEqual(['Old']);

    const stop = sweepMessages(store);

    await vi.advanceTimersByTimeAsync(30 * DAY - 2 * 60 * 60 * 1000);
    expect(texts()).toEqual(['Old']);
    await vi.advanceTimersByTimeAsync(4 * 60 * 60 * 1000);
    expect(texts()).toEqual([]);

    stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps going when the database is down', async () => {
    const remove = vi.spyOn(store, 'deleteMessagesBefore').mockRejectedValue(new Error('down'));
    const stop = sweepMessages(store);

    await vi.advanceTimersByTimeAsync(3 * 60 * 60 * 1000);
    expect(remove).toHaveBeenCalledTimes(4);
    stop();
  });
});
