import { beforeEach, describe, expect, it } from 'vitest';

import type { Avatar } from './avatar.ts';
import type { Command } from './command.ts';
import { LiveRoom, type LiveContent } from './live-room.ts';
import type { LiveAction, LiveEvent, Role } from './protocol.ts';
import { onFloor, onWall, roomWith, RULES } from './test-rules.ts';
import { tileAt } from './walk.ts';

const avatar: Avatar = { body: 'luna', palette: 'sage', hat: null, held: null };
const wardrobe = { bodies: ['luna'], palettes: ['sage', 'rose'], hats: ['beret'], held: [] };
const place: Command = { type: 'place', item: onFloor('lamp', 0, 4) };

let time: number;
let heard: Record<string, LiveEvent[]>;
let changes: LiveContent[];
let live: LiveRoom;
let number: number;

const join = (id: string, role: Role = 'guest'): void => {
  heard[id] = [];
  live.join(id, role, { name: id, avatar });
};

const act = (id: string, action: LiveAction): void => live.act(id, { number: ++number, action });

/** What a visitor has heard since the last time */
const listen = (id: string): LiveEvent[] => heard[id]!.splice(0);
const typesOf = (events: LiveEvent[]): string[] => events.map(({ type }) => type);

const welcomeOf = (id: string): Extract<LiveEvent, { type: 'welcome' }> => {
  act(id, { type: 'sync' });

  const welcome = heard[id]!.at(-1)!;

  if (welcome.type !== 'welcome') {
    throw new Error('Not welcome');
  }

  return welcome;
};

const mothOf = (id: string) => welcomeOf(id).visitors.find((visitor) => visitor.id === id)!.moth;

beforeEach(() => {
  time = 1000;
  number = 0;
  heard = {};
  changes = [];
  live = new LiveRoom({
    room: roomWith(onWall('door', 'right', 4), onFloor('sofa', 1, 3)),
    rules: RULES,
    visitorLimit: 10,
    wardrobe,
    now: () => time,
    tell: (event, to) => Object.entries(heard).forEach(([id, events]) => (to === undefined || to === id) && events.push(event)),
    onChange: (content) => changes.push(content)
  });
});

describe('coming and going', () => {
  it('comes in through the door, and tells the others', () => {
    join('ann', 'owner');
    listen('ann');
    join('ben');

    const [welcome, ...rest] = listen('ben');

    expect(rest).toEqual([]);
    expect(welcome).toMatchObject({ type: 'welcome', you: 'ben', answered: 0, room: live.room, messages: [] });
    expect(listen('ann')).toMatchObject([{ type: 'arrived', visitor: { id: 'ben', role: 'guest', name: 'ben', moth: { position: { x: 4.5, y: 0.5 } } } }]);
  });

  it('gives everyone a place of their own', () => {
    const everyone = ['ann', 'ben', 'cas', 'dee'];

    everyone.forEach((id) => join(id));
    time += 10_000;

    const places = everyone.map((id) => JSON.stringify(tileAt(mothOf(id).position)));

    expect(new Set(places).size).toBe(everyone.length);
  });

  it('keeps the moth of someone who is away, and catches them up when they return', () => {
    join('ann', 'owner');
    join('ben');
    act('ann', { type: 'say', text: 'one' });
    live.drop('ben');
    listen('ann');
    listen('ben');
    heard.ben = [];

    act('ann', { type: 'say', text: 'two' });
    act('ann', { type: 'edit', command: place });
    listen('ben');
    live.resume('ben');

    expect(typesOf(listen('ann'))).toEqual(['said', 'edited', 'away']);
    expect(listen('ben')).toMatchObject([{
      type: 'welcome',
      room: { items: expect.arrayContaining([place.type === 'place' && place.item]) as unknown },
      messages: [{ text: 'one' }, { text: 'two' }]
    }]);
  });

  it('does not repeat what was said before someone came in', () => {
    join('ann', 'owner');
    act('ann', { type: 'say', text: 'about ben' });
    join('ben');

    expect(listen('ben')).toMatchObject([{ type: 'welcome', messages: [] }]);
  });

  it('forgets who has left', () => {
    join('ann', 'owner');
    join('ben');
    listen('ann');
    live.leave('ben');
    live.leave('ben');
    act('ben', { type: 'say', text: 'still here' });

    expect(listen('ann')).toEqual([{ type: 'left', id: 'ben' }]);
  });
});

describe('moving', () => {
  it('tells everyone where a moth is going, and works out the rest itself', () => {
    join('ann', 'owner');
    join('ben');
    time += 10_000;
    listen('ann');
    act('ben', { type: 'walk', to: { x: 0, y: 0 } });

    expect(listen('ann')).toMatchObject([{ type: 'moved', id: 'ben', moth: { path: { length: expect.any(Number) as number } } }]);
    time += 10_000;
    expect(mothOf('ben')).toMatchObject({ path: [], position: { x: 0.5, y: 0.5 } });
  });

  it('only corrects the visitor who wants something impossible', () => {
    join('ann', 'owner');
    join('ben');
    listen('ann');
    listen('ben');
    act('ben', { type: 'walk', to: { x: 1, y: 3 } });

    expect(listen('ann')).toEqual([]);
    expect(listen('ben')).toMatchObject([{ type: 'moved', id: 'ben', answered: number }]);
  });

  it('ignores an action that it has already handled', () => {
    join('ann', 'owner');
    listen('ann');
    live.act('ann', { number: 5, action: { type: 'say', text: 'once' } });
    live.act('ann', { number: 5, action: { type: 'say', text: 'twice' } });

    expect(listen('ann')).toMatchObject([{ message: { text: 'once' } }]);
  });
});

describe('editing', () => {
  it('refuses to let a guest change anything', () => {
    join('ann', 'owner');
    join('ben');
    listen('ann');
    listen('ben');

    const before = live.room;

    act('ben', { type: 'edit', command: place });

    expect(live.room).toBe(before);
    expect(changes).toEqual([]);
    expect(listen('ann')).toEqual([]);
    expect(listen('ben')).toEqual([{ type: 'refused', number, reason: 'not-owner' }]);
  });

  it('shows everyone what the owner changes, and saves it', () => {
    join('ann', 'owner');
    join('ben');
    listen('ben');
    act('ann', { type: 'edit', command: place });

    expect(listen('ben')).toEqual([{ type: 'edited', by: 'ann', number, command: place }]);
    expect(changes).toEqual([{ room: live.room, visitorLimit: 10 }]);
  });

  it('holds the owner to the rules too', () => {
    join('ann', 'owner');
    join('ben');
    listen('ann');
    listen('ben');
    act('ann', { type: 'edit', command: { type: 'remove', id: 'door' } });

    expect(listen('ann')).toEqual([{ type: 'refused', number, reason: 'last-door' }]);
    expect(listen('ben')).toEqual([]);
  });

  it('moves everyone out of the way, each to a place of their own', () => {
    join('ann', 'owner');
    join('ben');
    time += 10_000;

    const tiles = ['ann', 'ben'].map((id) => tileAt(mothOf(id).position));

    listen('ben');
    act('ann', {
      type: 'edit',
      command: { type: 'batch', commands: tiles.map((tile, index) => ({ type: 'place', item: onFloor('lamp', tile.x, tile.y, { id: `${index}` }) })) }
    });
    expect(typesOf(listen('ben'))).toEqual(['edited', 'moved', 'moved']);

    time += 10_000;

    const after = ['ann', 'ben'].map((id) => tileAt(mothOf(id).position));

    expect(after[0]).not.toEqual(after[1]);
    after.forEach((tile) => expect(tiles).not.toContainEqual(tile));
  });
});

describe('the number of visitors', () => {
  it('is up to the owner, and is saved with the room', () => {
    join('ann', 'owner');
    join('ben');
    expect(welcomeOf('ben').visitorLimit).toBe(10);
    listen('ben');
    act('ann', { type: 'limit', visitors: 1 });

    // Ben can stay
    expect(listen('ben')).toEqual([{ type: 'limited', visitorLimit: 1 }]);
    expect(changes).toEqual([{ room: live.room, visitorLimit: 1 }]);
    expect(welcomeOf('ben')).toMatchObject({ visitorLimit: 1, visitors: { length: 2 } });
  });

  it('is not up to a guest', () => {
    join('ann', 'owner');
    join('ben');
    listen('ben');
    act('ben', { type: 'limit', visitors: 20 });

    expect(listen('ben')).toEqual([{ type: 'refused', number, reason: 'not-owner' }]);
    expect(changes).toEqual([]);
  });
});

describe('being seen and heard', () => {
  beforeEach(() => {
    join('ann', 'owner');
    join('ben');
    listen('ann');
    listen('ben');
  });

  it('passes on what someone says and how they look', () => {
    act('ben', { type: 'introduce', name: 'Benny', avatar: { ...avatar, hat: 'beret' } });
    act('ben', { type: 'say', text: 'Hi' });
    act('ben', { type: 'wave' });

    expect(listen('ann')).toEqual([
      { type: 'introduced', id: 'ben', name: 'Benny', avatar: { ...avatar, hat: 'beret' } },
      { type: 'said', message: { number: 1, by: 'ben', name: 'Benny', text: 'Hi' } },
      { type: 'waved', id: 'ben' }
    ]);
  });

  it('ignores an outfit that does not exist', () => {
    act('ben', { type: 'introduce', name: 'Benny', avatar: { ...avatar, hat: 'crown' } });
    act('ben', { type: 'introduce', name: 'Benny', avatar: undefined as unknown as Avatar });

    expect(listen('ann')).toEqual([]);
  });

  it('slows down someone who talks too fast, but not for long', () => {
    for (let index = 0; index < 10; index++) {
      act('ben', { type: 'say', text: `${index}` });
    }

    expect(typesOf(listen('ann')).every((type) => type === 'said')).toBe(true);
    expect(listen('ben').filter(({ type }) => type === 'refused')).toHaveLength(4);

    time += 10_000;
    act('ben', { type: 'say', text: 'sorry' });
    expect(listen('ann')).toMatchObject([{ message: { text: 'sorry' } }]);
  });
});
