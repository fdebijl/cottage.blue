import { SURFACES, type Room, type Surface, type SurfaceKind } from '@cottage/core';
import { useState } from 'react';

import type { Cottage } from '../cottage/cottage.ts';
import { Choice, Segments } from './controls.tsx';
import { toLabel } from './labels.ts';
import { FinishPicture } from './pictures.tsx';

const WALLS = { both: 'Both walls', left: 'Left', right: 'Right' } as const;

type WallChoice = keyof typeof WALLS;

const KINDS: readonly { kind: SurfaceKind; title: string }[] = [
  { kind: 'wall', title: 'Walls' },
  { kind: 'panels', title: 'Panels' },
  { kind: 'floor', title: 'Floor' }
];

const surfacesOf = (kind: SurfaceKind, wall: WallChoice): Surface[] =>
  (Object.keys(SURFACES) as Surface[]).filter((surface) =>
    SURFACES[surface] === kind && (kind === 'floor' || wall === 'both' || surface.startsWith(wall)));

/** Finishes for the floor and the walls */
export const PaintTab = ({ cottage, room: { finishes } }: { cottage: Cottage; room: Room }) => {
  const [wall, setWall] = useState<WallChoice>('both');

  return (
    <>
      <Segments label="Which wall to paint" options={WALLS} value={wall} onChange={setWall} />
      {KINDS.map(({ kind, title }) => {
        const surfaces = surfacesOf(kind, wall);

        return (
          <section key={kind}>
            <h3>{title}</h3>
            {Object.entries(cottage.catalogue.finishes[kind]).map(([type, { variants }]) => (
              <div key={type} className="choices" role="group" aria-label={toLabel(type)}>
                {Object.keys(variants).map((variant) => (
                  <Choice
                    key={variant}
                    label={`${toLabel(type)}, ${variant}`}
                    isChosen={surfaces.every((surface) =>
                      finishes[surface].type === type && finishes[surface].variant === variant)}
                    onChoose={() => cottage.paint(surfaces, { type, variant })}
                  >
                    <FinishPicture pictures={cottage.pictures} kind={kind} type={type} variant={variant} />
                  </Choice>
                ))}
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
};
