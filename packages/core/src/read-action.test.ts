import { describe, expect, it } from 'vitest';

import type { Command } from './command.ts';
import { cleanMessage, cleanName, readAction, readCommand } from './read-action.ts';
import { onFloor, onWall } from './test-rules.ts';

const commands: Command[] = [
  { type: 'place', item: onFloor('lamp', 1, 2, { on: 'table' }) },
  { type: 'place', item: onWall('door', 'left', 3) },
  { type: 'move', id: 'sofa', to: { x: 1, y: 2, rotation: 3 } },
  { type: 'remove', id: 'sofa' },
  { type: 'recolour', id: 'sofa', variant: 'fancy' },
  { type: 'paint', surface: 'floor', finish: { type: 'boards', variant: 'plain' } }
];

const nest = (depth: number): Command =>
  (depth === 1 ? commands[3]! : { type: 'batch', commands: [nest(depth - 1)] });

describe('readCommand', () => {
  it('keeps every command that the game knows', () => {
    commands.forEach((command) => expect(readCommand(command)).toEqual(command));
    expect(readCommand({ type: 'batch', commands })).toEqual({ type: 'batch', commands });
  });

  it('leaves out whatever does not belong in it', () => {
    const extra = { secret: 1 };

    expect(readCommand({ type: 'place', item: { ...onFloor('lamp', 1, 2), ...extra }, ...extra })).toEqual({ type: 'place', item: onFloor('lamp', 1, 2) });
    expect(readCommand({ type: 'move', id: 'sofa', to: { wall: 'left', start: 1, x: 2, ...extra } }))
      .toEqual({ type: 'move', id: 'sofa', to: { wall: 'left', start: 1 } });
  });

  it.each([
    null,
    [],
    'remove',
    { type: 'explode' },
    { type: 'constructor' },
    { type: 'place' },
    { type: 'place', item: { ...onFloor('lamp', 1, 2), id: 5 } },
    { type: 'place', item: { ...onFloor('lamp', 1, 2), x: '1' } },
    { type: 'place', item: { ...onFloor('lamp', 1, 2), x: NaN } },
    { type: 'place', item: { ...onFloor('lamp', 1, 2), on: {} } },
    { type: 'place', item: { ...onFloor('lamp', 1, 2), id: 'x'.repeat(65) } },
    { type: 'place', item: { ...onFloor('lamp', 1, 2), id: 'null\u0000' } },
    { type: 'move', id: 'sofa', to: null },
    { type: 'remove', id: ['sofa'] },
    { type: 'recolour', id: 'sofa' },
    { type: 'paint', surface: 'floor', finish: null },
    { type: 'batch', commands: { length: 1 } },
    { type: 'batch', commands: [{ type: 'remove', id: 'sofa' }, null] }
  ])('refuses %j', (value) => {
    expect(readCommand(value)).toBeNull();
  });

  it('limits how large and how deep a batch can be', () => {
    const batch = (length: number) => ({ type: 'batch', commands: Array.from({ length }, () => commands[3]) });

    expect(readCommand(batch(99))).not.toBeNull();
    expect(readCommand(batch(100))).toBeNull();
    expect(readCommand({ type: 'batch', commands: [batch(60), batch(60)] })).toBeNull();
    expect(readCommand(nest(4))).not.toBeNull();
    expect(readCommand(nest(5))).toBeNull();
  });
});

describe('readAction', () => {
  it.each([
    { type: 'walk', to: { x: 1, y: 2 } },
    { type: 'sit', seat: { item: 'sofa', index: 1 } },
    { type: 'touch', item: 'sofa' },
    { type: 'wave' },
    { type: 'sync' },
    { type: 'say', text: 'Hi' },
    { type: 'edit', command: commands[0] },
    { type: 'limit', visitors: 1 },
    { type: 'limit', visitors: 20 }
  ])('keeps %j', (action) => {
    expect(readAction({ number: 1, action })).toEqual({ number: 1, action });
  });

  it.each([
    undefined,
    { number: 1 },
    { number: 0, action: { type: 'wave' } },
    { number: 1.5, action: { type: 'wave' } },
    { number: '1', action: { type: 'wave' } },
    { number: 1, action: { type: 'walk', to: { x: 1 } } },
    { number: 1, action: { type: 'sit', seat: { item: 'sofa' } } },
    { number: 1, action: { type: 'touch' } },
    { number: 1, action: { type: 'say', text: ' \n ' } },
    { number: 1, action: { type: 'say', text: { toString: 'x' } } },
    { number: 1, action: { type: 'edit', command: {} } },
    { number: 1, action: { type: 'limit', visitors: 0 } },
    { number: 1, action: { type: 'limit', visitors: 21 } },
    { number: 1, action: { type: 'limit', visitors: 2.5 } },
    { number: 1, action: { type: 'limit', visitors: '5' } },
    { number: 1, action: { type: 'fly' } }
  ])('refuses %j', (value) => {
    expect(readAction(value)).toBeNull();
  });
});

describe('text', () => {
  it('fits on one line', () => {
    expect(cleanMessage('  one\r\n\ttwo\u2028three\u0000 ')).toBe('one two three');
    expect(cleanMessage('x'.repeat(5000))).toHaveLength(200);
  });

  it('cannot turn the text around it back to front', () => {
    expect(cleanMessage('\u202Eolleh')).toBe('olleh');
  });

  it('keeps emoji and other scripts whole', () => {
    expect(cleanMessage('👩‍🌾 مرحبا नमस्ते')).toBe('👩‍🌾 مرحبا नमस्ते');
    expect(cleanName('🦋'.repeat(30))).toBe('🦋'.repeat(24));
  });

  it('gives everyone a name', () => {
    expect(['', '   ', '\u200B\u200D', null, 5].map(cleanName)).toEqual(['Moth', 'Moth', 'Moth', 'Moth', 'Moth']);
    expect(cleanName(' Ann ')).toBe('Ann');
  });
});
