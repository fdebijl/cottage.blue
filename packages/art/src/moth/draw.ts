import type { Avatar } from '@cottage/core';

import { hex, mix, TRANSPARENT, withAlpha, type Colour } from '../colour.ts';
import { clamp, hash, lerp } from '../noise.ts';
import { PixelBuffer } from '../pixel-buffer.ts';
import { MOTH_BODIES, type MothBody, type MothBodyName } from './bodies.ts';
import { drawHat, type HatName } from './hats.ts';
import { MOTH_PALETTES, type MothPalette, type MothPaletteName } from './palettes.ts';
import { MOTH_POSES, type MothPose } from './poses.ts';

/** Everything a player chooses about their moth */
export interface MothLook extends Avatar {
  body: MothBodyName;
  palette: MothPaletteName;
  hat: HatName | null;
  held: HeldItem | null;
}

export type HeldItem = 'mug' | 'strawberry';

export const MOTH_WIDTH = 140;
export const MOTH_HEIGHT = 130;

/** The pixel of a moth sprite that belongs on its position in the room */
export const MOTH_ANCHOR = { x: 69, y: 118 } as const;

/** The same for a seated moth. It is lower in the sprite, so that the moth sinks into its seat. */
export const SEAT_ANCHOR = { x: 69, y: 111 } as const;

const CX = MOTH_ANCHOR.x;
const BASE = MOTH_ANCHOR.y;

const EYE = hex('#3f2c48');
const OUTLINE = hex('#3d2838');
const MOUTH = hex('#87505f');
const BLUSH = hex('#ef8d86');
const WHITE = hex('#ffffff');
const EYE_SHINE = hex('#fffdf6');
const STEAM = hex('#fffaec');

type Paint = (layer: PixelBuffer) => void;

/** A moth turned to face some direction, being drawn part by part from back to front */
interface Figure {
  body: MothBody;
  palette: MothPalette;
  pose: MothPose;
  /** Angle it faces, in radians: 0 is towards the viewer, a quarter turn is to the right of the screen */
  facing: number;
  /** 1 facing the viewer, -1 facing away */
  front: number;
  /** 1 facing the right of the screen, -1 facing left */
  side: number;
  buffer: PixelBuffer;
  /** Scratch space for the part being drawn */
  layer: PixelBuffer;
  /** Where the body is drawn relative to its feet, and the head relative to its body */
  bodyShift: { x: number; y: number };
  headShift: { x: number; y: number };
}

/** Turns a position on the moth into a screen column, and a distance towards the viewer */
const turn = ({ front, side }: Figure, left: number, forward: number): [x: number, near: number] => [
  CX + left * front + forward * side,
  forward * front - left * side
];

const wrapAngle = (angle: number): number => {
  const turned = (angle + Math.PI) % (2 * Math.PI);

  return (turned < 0 ? turned + 2 * Math.PI : turned) - Math.PI;
};

const radiusAt = (profile: MothBody['mantle']['profile'], y: number): number => {
  const [firstY, firstRadius] = profile[0]!;

  if (y <= firstY) {
    return firstRadius;
  }

  for (let index = 1; index < profile.length; index++) {
    const [y0, r0] = profile[index - 1]!;
    const [y1, r1] = profile[index]!;

    if (y <= y1) {
      return lerp(r0, r1, (y - y0) / (y1 - y0));
    }
  }

  return profile.at(-1)![1];
};

const inkFor = (neighbour: Colour): Colour => mix(neighbour, OUTLINE, 0.7);

/** Draws one outlined part on top of the rest. `details` goes over the outline. */
const drawPart = (figure: Figure, paint: Paint, shift = { x: 0, y: 0 }, details?: Paint): void => {
  const { layer } = figure;

  layer.clear();
  paint(layer);
  layer.outline(inkFor);
  details?.(layer);
  figure.buffer.blit(layer, shift.x, shift.y);
};

/** Thickness of the tails, relative to the first sketches */
const TAIL_SCALE = 0.62;

const drawTails = (figure: Figure): void => {
  const { body, palette, front, pose } = figure;
  // Tucked in when seated, so that they do not stick out through an armrest
  const length = body.tails * (pose.seated ? 0.8 : 1);

  if (!length) {
    return;
  }

  const spread = (lerp(28, 66, Math.abs(front)) * Math.PI) / 180;

  const tails = [-1, 1].map((wing) => {
    const along = (distance: number, bend: number) => {
      const angle = spread * bend * wing + pose.tailSwing * bend;
      const [x, near] = turn(figure, Math.sin(angle) * distance, -Math.cos(angle) * distance);

      return { x, y: near > 0 ? BASE - 3 + near * 0.2 : BASE - 4 + near * 0.3, near };
    };

    return { root: along(length * 0.4, 0.8), middle: along(length * 0.74, 0.9), tip: along(length, 1.08) };
  });

  tails.sort((a, b) => a.tip.near - b.tip.near);

  for (const { root, middle, tip } of tails) {
    const tones = tip.x > CX + 4 ? palette.wing.slice(1) : palette.wing;

    drawPart(figure, (layer) => {
      layer.capsule(root.x, root.y - 3, middle.x, middle.y, 5.6 * TAIL_SCALE, 3.2 * TAIL_SCALE, tones);
      layer.capsule(middle.x, middle.y, tip.x, tip.y, 3.2 * TAIL_SCALE, 2.7 * TAIL_SCALE, tones);
      layer.ellipse(tip.x + Math.sign(tip.x - middle.x) * 2, tip.y, 3.4 * TAIL_SCALE + 0.4, 3 * TAIL_SCALE + 0.4, palette.tailTip);
    });
  }
};

const drawFeet = (figure: Figure): void => {
  const { body: { feet }, palette, pose, side } = figure;
  const tones = palette.fur.slice(1);

  const pair = [
    { left: -feet.spread, forward: feet.spread - pose.stride / 2, lift: pose.rightFootLift },
    { left: feet.spread, forward: feet.spread + pose.stride / 2, lift: pose.leftFootLift }
  ].map(({ left, forward, lift }) => {
    const [x, near] = turn(figure, left, forward);

    return { x, near, lift };
  });

  pair.sort((a, b) => a.near - b.near);

  for (const { x, near, lift } of pair) {
    drawPart(figure, (layer) => {
      layer.ellipse(
        x + side * 3,
        BASE - 3.5 + near * 0.35 - lift,
        feet.radius + Math.abs(side),
        feet.radius * 0.62,
        tones
      );
    });
  }
};

interface Antenna {
  points: { x: number; y: number }[];
  isInFront: boolean;
}

const ANTENNA_SEGMENTS = 22;

const layOutAntennae = (figure: Figure): Antenna[] => {
  const { body: { head, antennae }, pose, side } = figure;

  return [-1, 1].map((ear) => {
    let tipNear = 0;

    const points = Array.from({ length: ANTENNA_SEGMENTS + 1 }, (_, index) => {
      const t = index / ANTENNA_SEGMENTS;
      const outwards = head.rx * 0.35 + t * antennae.dx + Math.sin(t * 3) * antennae.bow;
      const [x, near] = turn(figure, ear * outwards, t * antennae.dx * 0.6);

      tipNear = near;

      return {
        x,
        y: head.y - head.ry * 0.62 - t * antennae.dy + t * t * (antennae.curl + pose.droop) + near * 0.12
      };
    });

    return { points, isInFront: tipNear > 8 && Math.abs(side) > 0.5 };
  });
};

const drawAntenna = (figure: Figure, { points }: Antenna): void => {
  const { body: { antennae }, palette } = figure;
  const width = points.at(-1)!.x - points[0]!.x;
  const direction = Math.sign(width) || 1;
  // Seen from the side, the comb is foreshortened
  const openness = Math.max(0.75, Math.abs(width) / antennae.dx);

  drawPart(figure, (layer) => {
    points.forEach(({ x, y }, index) => {
      if (index <= 4 || index % antennae.combStep !== 0) {
        return;
      }

      const tooth = Math.round(antennae.comb * Math.sin((index / ANTENNA_SEGMENTS) * 2.9)) + 1;

      layer.line(x, y, x + direction * tooth * 0.4, y - tooth * Math.min(1, openness), palette.antennae[0]!);
      layer.line(x, y, x + direction * tooth * 0.7, y + tooth * 0.8, palette.antennae[1]!);

      if (openness < 0.9) {
        layer.line(x, y, x - direction * tooth * 0.7, y + tooth * 0.3, palette.antennae[1]!);
      }
    });

    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1]!;
      const to = points[index]!;

      layer.line(from.x, from.y, to.x, to.y, palette.antennae[2]!, 2);
    }
  }, figure.headShift);
};

/** The wings, worn as a cloak: a turned surface painted by the angle around the body */
const drawMantle = (figure: Figure): void => {
  const { body: { mantle, pattern }, palette, facing } = figure;
  const top = mantle.profile[0]![0];
  const bottom = mantle.profile.at(-1)![0];

  const edge = (y: number, screenSide: number): number => {
    const flare = mantle.flare * Math.sin(wrapAngle((screenSide * Math.PI) / 2 - facing)) ** 2;

    return radiusAt(mantle.profile, y) * (1 + flare * clamp((y - top) / (bottom - top), 0, 1));
  };

  drawPart(figure, (layer) => {
    for (let y = top; y < bottom + 12; y++) {
      const leftEdge = edge(y, -1);
      const rightEdge = edge(y, 1);

      for (let x = Math.ceil(CX - leftEdge); x <= CX + rightEdge; x++) {
        const radius = x < CX ? leftEdge : rightEdge;
        const nx = clamp((x - CX) / radius, -1, 1);
        const screenAngle = Math.asin(nx);
        const angle = wrapAngle(screenAngle - facing);
        const fromFront = Math.abs(angle);
        const hem = bottom - radius * 0.12 + radius * 0.25 * Math.cos(screenAngle) + mantle.hem(angle);
        const drop = (y - top) / (hem - top);
        const opening = (mantle.opening + Math.max(0, drop - 0.72) * mantle.parting) / 26;

        if (fromFront < opening) {
          if (y < hem - 1) {
            layer.set(x, y, palette.fur[(y + (x & 1) * 2) % 6 === 0 || nx > 0.5 ? 2 : 1]!);
          }

          continue;
        }

        if (y > hem) {
          continue;
        }

        const fromOpening = (fromFront - opening) * radius;

        if (mantle.opening && fromOpening < 2) {
          layer.set(x, y, palette.line);
        } else if (mantle.opening && fromOpening < 3 && mantle.hasSeam) {
          layer.set(x, y, palette.wing[0]!);
        } else if (mantle.hasSeam && (Math.PI - fromFront) * radius < 0.9) {
          layer.set(x, y, palette.wing[3]!);
        } else {
          layer.set(x, y, pattern({
            angle,
            y,
            hem,
            radius,
            drop,
            tone: nx < -0.66 ? 0 : nx < 0.02 ? 1 : nx < 0.68 ? 2 : 3,
            palette,
            distanceTo: (spot) => {
              const spotAngle = wrapAngle(spot * (angle < 0 ? -1 : 1) + facing);
              const visible = Math.cos(spotAngle);

              return visible < 0.25
                ? null
                : ((Math.sin(screenAngle) - Math.sin(spotAngle)) * radius) / Math.max(0.55, visible * 0.35 + 0.65);
            }
          }));
        }
      }
    }
  }, figure.bodyShift);
};

export const HELD_ITEMS: Record<HeldItem, (figure: Figure, x: number, y: number) => { paint: Paint; details?: Paint }> = {
  mug: ({ body: { hands: { width, height }, mug }, side }, x, y) => ({
    paint: (layer) => {
      // The handle is behind the mug when seen from the side
      if (Math.abs(side) < 0.9) {
        layer.rect(x + width, y + 2, 3, height - 5, mix(mug, hex('#5a3040'), 0.3));
      }

      layer.rect(x, y, width, height, mug);
      layer.rect(x, y, 2, height, mix(mug, STEAM, 0.45));
      layer.rect(x, y, width, 2, hex('#7d4f47'));
    },
    details: (layer) => {
      for (const [dx, dy] of [[3, -3], [4, -4], [4, -5], [width - 4, -2], [width - 4, -3], [width - 3, -4]] as const) {
        layer.set(x + dx, y + dy, STEAM);
      }
    }
  }),
  strawberry: ({ body: { hands: { width, height } } }, x, y) => ({
    paint: (layer) => {
      layer.polygon(
        [
          [x, y + 2],
          [x + width, y + 2],
          [x + width * 0.8, y + height * 0.7],
          [x + width * 0.5, y + height + 1],
          [x + width * 0.2, y + height * 0.7]
        ],
        (px, py) => hex((px + py * 2) % 5 === 0 ? '#fbe0a0' : px < x + width * 0.5 ? '#e2604f' : '#b93f47')
      );
      layer.capsule(x + 1, y + 1, x + width - 1, y + 1, 1.4, 1.4, hex('#7f9b58'));
    }
  })
};

/** The paws and what they carry. Hidden behind the body when the moth faces away. */
const drawHeld = (figure: Figure, item: HeldItem): void => {
  const { body, palette, front, side, pose } = figure;
  const { hands } = body;

  if (front < -0.01) {
    return;
  }

  const paws = (pose.reach ? [1] : [-1, 1]).map((hand) => {
    const [x, near] = turn(figure, hand * (hands.width * 0.5 + 2.2), hands.reach + Math.abs(side) * 2);

    return {
      near: near + 0.5,
      draw: () => drawPart(figure, (layer) => {
        layer.ellipse(x, hands.y + hands.height * 0.55 + near * 0.12, hands.paw, hands.paw * 0.9, palette.fur);
      }, figure.bodyShift)
    };
  });

  const [x, near] = turn(figure, 0, hands.reach + 1 + Math.abs(side) * 3);
  const { paint, details } = HELD_ITEMS[item](
    figure,
    Math.round(x - hands.width / 2),
    Math.round(hands.y + near * 0.12)
  );

  [...paws, { near, draw: () => drawPart(figure, paint, figure.bodyShift, details) }]
    .sort((a, b) => a.near - b.near)
    .forEach((part) => part.draw());
};

const drawRuff = (figure: Figure): void => {
  const { body: { ruff }, palette: { fur } } = figure;
  const { y: top, radius, height, tufts } = ruff;

  drawPart(figure, (layer) => {
    for (let index = 0; index < tufts; index++) {
      const t = index / (tufts - 1);
      const x = CX - radius + t * radius * 2;
      const y = top + Math.sin(t * Math.PI) * radius * 0.31;
      const tones = t > 0.7 ? fur.slice(1) : fur.slice(0, 3);

      layer.capsule(x, y - height * 0.4, x + (t - 0.5) * 7, y + height * 0.72, ruff.tuftRadius, 1.3, tones);
    }

    for (let index = 0; index < 9; index++) {
      const t = index / 8;
      const x = CX - radius * 0.75 + t * radius * 1.5;
      const y = top - 1 + Math.sin(t * Math.PI) * radius * 0.13;

      layer.capsule(x, y - 1.6, x + (t - 0.5) * 4, y + height * 0.4, 2.8, 1.2, fur[t > 0.75 ? 2 : 0]!);
    }
  }, figure.bodyShift, (layer) => {
    for (let index = 0; index < 8; index++) {
      const t = index / 7;
      const x = CX - radius * 0.68 + t * radius * 1.36;
      const y = top + height * 0.3 + Math.sin(t * Math.PI) * radius * 0.13;

      layer.line(x, y, x + (t - 0.5) * 3, y + 2, fur[2]!);
    }
  });
};

const eyeColour = (u: number, v: number, lid: number, palette: MothPalette): Colour => {
  if ((u / 6) ** 2 + (v / 7.2) ** 2 > 0.99) {
    return TRANSPARENT;
  }

  if (lid && v < lid - 7.2) {
    return palette.fur[2]!;
  }

  if (u >= 1.6 && u < 3.4 && v >= 1.6 && v < 3.4) {
    return mix(palette.iris, WHITE, 0.6);
  }

  if (((u + 2) / 2.3) ** 2 + ((v + 3.4) / 2.4) ** 2 <= 1) {
    return EYE_SHINE;
  }

  return ((u - 0.6) / 3.8) ** 2 + ((v - 3.9) / 2.7) ** 2 <= 1 ? palette.iris : EYE;
};

/** A closed eye is a lash line that sags in the middle */
const closedEyeColour = (u: number, v: number): Colour => {
  const lash = 3.2 - (u / 6) ** 2 * 3.4;

  return Math.abs(u) <= 6 && v >= lash - 1 && v < lash + 1 ? EYE : TRANSPARENT;
};

const drawFace = (figure: Figure, layer: PixelBuffer): void => {
  const { body: { head, eyes }, palette, front, side, facing, pose } = figure;

  if ((front < 0.1 && Math.abs(side) < 0.9) || front < -0.5) {
    for (let index = 0; index < 10; index++) {
      const x = Math.round(CX + (hash(index, 71) - 0.5) * head.rx * 1.25);
      const y = Math.round(head.y + (hash(index, 72) - 0.5) * head.ry);

      layer.line(x, y, x + (x > CX ? 1 : -1), y + 2, palette.fur[2]!);
    }
  }

  if (front <= -0.1) {
    return;
  }

  const draw = (x: number, y: number, colour: Colour): void => {
    if ((Math.abs(x - CX) / head.rx) ** 2.3 + (Math.abs(y - head.y) / head.ry) ** 2.3 < 0.95) {
      layer.set(x, y, colour);
    }
  };

  // The face turns a little less than the head, so that both eyes stay visible for longer
  const turned = facing > Math.PI ? facing - 2 * Math.PI : facing;
  const gaze = turned * (0.6 + 0.22 * clamp((Math.abs(turned) - Math.PI / 4) / (Math.PI / 4), 0, 1));
  const eyeY = head.y + eyes.dy;

  for (const offset of [-eyes.spread, eyes.spread]) {
    const visible = Math.cos(offset + gaze);

    if (visible < 0.3) {
      continue;
    }

    const eyeX = Math.round(CX + Math.sin(offset + gaze) * head.rx);
    const squash = Math.min(1, visible / 0.85);
    const scale = eyes.radius / 6;

    for (let y = Math.floor(eyeY - 9); y <= eyeY + 9; y++) {
      for (let x = eyeX - 8; x <= eyeX + 8; x++) {
        const u = (x - eyeX) / squash / scale;
        const v = (y - eyeY) / scale;

        draw(x, y, pose.eyesClosed ? closedEyeColour(u, v) : eyeColour(u, v, eyes.lid, palette));
      }
    }
  }

  for (const offset of [-1, 1]) {
    const angle = offset * 1.02 * 0.98 + gaze;
    const visible = Math.cos(angle);

    if (visible < 0.12) {
      continue;
    }

    const cheekX = CX + Math.sin(angle) * head.rx;
    const cheekY = eyeY + eyes.radius * 1.45;
    const width = 3.6 * Math.max(0.5, visible + 0.2);

    for (let y = Math.floor(cheekY - 2); y <= cheekY + 2; y++) {
      for (let x = Math.floor(cheekX - 4); x <= cheekX + 4; x++) {
        if (((x - cheekX) / width) ** 2 + ((y - cheekY) / 1.8) ** 2 <= 1) {
          draw(x, y, mix(BLUSH, palette.fur[1]!, 0.25));
        }
      }
    }
  }

  const profile = side > 0 ? ['m...', '.mm.'] : ['...m', '.mm.'];
  const turnedSmile = Math.abs(side) < 0.9 ? ['m..m.m', '.mm.m.'] : profile;
  const smile = Math.abs(side) < 0.3 ? ['m..m..m', '.mm.mm.'] : turnedSmile;
  const mouthX = Math.round(CX + Math.sin(gaze) * (head.rx - 2)) - (smile[0]!.length >> 1);

  layer.stamp(mouthX, Math.round(eyeY + eyes.radius * 1.05), smile, { m: MOUTH });
};

const drawHead = (figure: Figure): void => {
  const { body: { head, tuft }, palette, side } = figure;
  const scale = head.rx / 21;
  const crown = head.y - head.ry - 2 * scale;

  drawPart(figure, (layer) => {
    layer.ellipse(CX, head.y, head.rx, head.ry, palette.fur, { exponent: head.exponent, noise: 0.1 });

    for (const [dx, drop] of [[-7, 3], [-3, 1], [1, 0], [5, 2], [8, 4]] as const) {
      const x = CX + dx * scale;
      const y = crown + drop * scale;

      layer.capsule(x, y + 4, CX + dx * scale * 1.25 - side * 2, y - tuft, 2.1 * scale, 1, palette.fur[0]!);
    }
  }, figure.headShift, (layer) => drawFace(figure, layer));
};

/** An arm that reaches for something in front of the moth */
const drawArm = (figure: Figure): { isInFront: boolean; draw: () => void } => {
  const { body: { hands, mantle }, palette, pose, front, side } = figure;
  // The right one, unless the whole body is in front of it
  const hand = front < -0.01 && side < -0.01 ? 1 : -1;
  // Low enough to leave the ruff uncovered
  const shoulderY = hands.y + 1;
  const shoulderRadius = radiusAt(mantle.profile, shoulderY) * 0.8;
  const [shoulderX] = turn(figure, hand * shoulderRadius, 2);
  // Reaching sideways as well as forward keeps the paw visible from every direction
  const [pawX, near] = turn(figure, hand * (shoulderRadius + 9 * pose.reach), 3 + hands.reach * pose.reach);
  const pawY = shoulderY + 1 - 5 * pose.reach + near * 0.12;

  return {
    isInFront: near > 0,
    draw: () => drawPart(figure, (layer) => {
      layer.capsule(shoulderX, shoulderY + 1, pawX, pawY, hands.paw * 0.8, hands.paw * 0.75, palette.fur.slice(1));
      layer.ellipse(pawX, pawY, hands.paw * 1.1, hands.paw, palette.fur);
    }, figure.bodyShift)
  };
};

/** Rows the collar and head drop when a moth sits down */
const SEATED_DROP = 4;

/** Squashes the mantle on the seat, and lowers everything above it */
const sitDown = (body: MothBody): MothBody => {
  const { profile } = body.mantle;
  const top = profile[0]![0];
  const bottom = profile.at(-1)![0];

  return {
    ...body,
    head: { ...body.head, y: body.head.y + SEATED_DROP },
    ruff: { ...body.ruff, y: body.ruff.y + SEATED_DROP },
    hands: { ...body.hands, y: body.hands.y + SEATED_DROP - 1 },
    mantle: {
      ...body.mantle,
      profile: profile.map(([y, radius]) => {
        const drop = (y - top) / (bottom - top);

        return [y + SEATED_DROP * (1 - drop), radius * (1 + 0.08 * drop)] as const;
      })
    }
  };
};

/** The soles of a seated moth, sticking out from under the mantle */
const drawSeatedFeet = (figure: Figure): void => {
  const { body: { feet, mantle }, palette, front, side } = figure;
  const hemRadius = mantle.profile.at(-1)![1];

  const pair = [-1, 1].map((foot) => {
    const [x, near] = turn(figure, foot * (feet.spread + 1.5), hemRadius * 0.92);

    return { x, near };
  });

  pair.sort((a, b) => a.near - b.near);

  for (const { x, near } of pair) {
    drawPart(figure, (layer) => {
      const rx = feet.radius * (0.85 + 0.35 * Math.abs(side));
      const ry = feet.radius * (0.62 + 0.33 * Math.max(0, front));

      layer.ellipse(x + side * 2, BASE - 4 + near * 0.25, rx, ry, palette.fur.slice(1));
    });
  }
};

const SHADOW = withAlpha(hex('#5a3d3a'), 0.32);

/** The shadow of a standing moth on the floor, with the same anchor as its sprites */
export const drawMothShadow = (name: MothBodyName): PixelBuffer => {
  const { profile, flare } = MOTH_BODIES[name].mantle;
  const radius = Math.round(Math.max(...profile.map(([, width]) => width)) * (1 + flare)) + 5;
  const buffer = new PixelBuffer(MOTH_WIDTH, MOTH_HEIGHT);

  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if ((x / radius) ** 2 + (y / (radius * 0.4)) ** 2 <= 1) {
        buffer.set(CX + x, BASE + y, SHADOW);
      }
    }
  }

  return buffer;
};

/** Draws one sprite. `degrees` is 0 facing the viewer, and 90 facing the right of the screen. */
export const drawMoth = (look: MothLook, degrees: number, pose: MothPose = MOTH_POSES.idle[0]): PixelBuffer => {
  const facing = (degrees * Math.PI) / 180;
  const front = Math.cos(facing);
  const side = Math.sin(facing);
  const body: MothBody = MOTH_BODIES[look.body];
  const bodyShift = { x: Math.round(pose.waddle * front), y: -pose.rise };

  const figure: Figure = {
    body: pose.seated ? sitDown(body) : body,
    palette: MOTH_PALETTES[look.palette],
    pose,
    facing,
    front,
    side,
    buffer: new PixelBuffer(MOTH_WIDTH, MOTH_HEIGHT),
    layer: new PixelBuffer(MOTH_WIDTH, MOTH_HEIGHT),
    bodyShift,
    headShift: {
      x: bodyShift.x * 2 + Math.round(pose.lean * side),
      y: bodyShift.y + Math.round(pose.lean * front * 0.5)
    }
  };

  const antennae = layOutAntennae(figure);
  const arm = pose.reach ? drawArm(figure) : null;
  const { head } = figure.body;

  drawTails(figure);

  if (!pose.seated) {
    drawFeet(figure);
  } else if (front < -0.01) {
    drawSeatedFeet(figure);
  }

  antennae.filter(({ isInFront }) => !isInFront).forEach((antenna) => drawAntenna(figure, antenna));

  if (arm && !arm.isInFront) {
    arm.draw();
  }

  drawMantle(figure);

  if (pose.seated && front >= -0.01) {
    drawSeatedFeet(figure);
  }

  if (look.held) {
    drawHeld(figure, look.held);
  }

  drawHead(figure);

  if (look.hat) {
    const { hat } = look;

    drawPart(figure, (layer) => {
      drawHat(hat, layer, { x: CX, y: head.y, rx: head.rx, ry: head.ry, facing });
    }, figure.headShift);
  }

  antennae.filter(({ isInFront }) => isInFront).forEach((antenna) => drawAntenna(figure, antenna));
  drawRuff(figure);

  if (arm?.isInFront) {
    arm.draw();
  }

  return figure.buffer;
};
