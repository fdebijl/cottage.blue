import { DIRECTIONS, type Direction } from '../direction.ts';
import { packSheet, type Sheet, type Sprite } from '../sheet.ts';
import { drawMoth, drawMothShadow, MOTH_ANCHOR, SEAT_ANCHOR, type MothLook } from './draw.ts';
import { MOTH_POSES, type MothAnimation, type MothPose } from './poses.ts';

export const MOTH_SHADOW_FRAME = 'shadow';

export const mothFrame = (animation: MothAnimation, index: number, direction: Direction): string =>
  `${animation}-${index}-${direction}`;

/** Draws every frame of one player's moth. Takes long enough on a phone to belong in a worker. */
export const bakeMoth = (look: MothLook): Sheet => {
  const sprites: Sprite[] = [{ name: MOTH_SHADOW_FRAME, image: drawMothShadow(look.body), anchor: MOTH_ANCHOR }];

  for (const [animation, poses] of Object.entries(MOTH_POSES) as [MothAnimation, readonly MothPose[]][]) {
    poses.forEach((pose, index) => {
      DIRECTIONS.forEach((direction, turn) => {
        sprites.push({
          name: mothFrame(animation, index, direction),
          image: drawMoth(look, turn * 45, pose),
          anchor: pose.seated ? SEAT_ANCHOR : MOTH_ANCHOR
        });
      });
    });
  }

  return packSheet(sprites);
};
