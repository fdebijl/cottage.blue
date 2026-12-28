import { describe, expect, it } from 'vitest';

import { isAvatar } from './avatar.ts';

const WARDROBE = { bodies: ['pip'], palettes: ['rose'], hats: ['toadstool'], held: ['mug'] };

describe('isAvatar', () => {
  it.each([
    { body: 'pip', palette: 'rose', hat: null, held: null },
    { body: 'pip', palette: 'rose', hat: 'toadstool', held: 'mug' }
  ])('accepts %j', (avatar) => {
    expect(isAvatar(avatar, WARDROBE)).toBe(true);
  });

  it.each([
    null,
    'pip',
    { body: 'pip', palette: 'rose' },
    { body: 'wasp', palette: 'rose', hat: null, held: null },
    { body: 'pip', palette: 'rose', hat: 'constructor', held: null },
    { body: ['pip'], palette: 'rose', hat: null, held: null }
  ])('rejects %j', (avatar) => {
    expect(isAvatar(avatar, WARDROBE)).toBe(false);
  });
});
