import { WARDROBE, type MothLook } from '@cottage/art';
import { LONGEST_NAME } from '@cottage/core';
import { useEffect } from 'react';

import type { Cottage } from '../cottage/cottage.ts';
import { Choice } from './controls.tsx';
import { toLabel } from './labels.ts';
import { Panel } from './Panel.tsx';
import { MothPicture } from './pictures.tsx';

interface OptionsProps<K extends keyof MothLook> {
  cottage: Cottage;
  look: MothLook;
  title: string;
  /** The part of the look that these options change */
  part: K;
  options: readonly MothLook[K][];
}

const Options = <K extends keyof MothLook>({ cottage, look, title, part, options }: OptionsProps<K>) => (
  <section>
    <h3>{title}</h3>
    <div className="choices moths" role="group" aria-label={title}>
      {options.map((option) => (
        <Choice
          key={option}
          label={toLabel(option ?? 'nothing')}
          isChosen={look[part] === option}
          isLabelled
          onChoose={() => cottage.setLook({ ...look, [part]: option })}
        >
          <MothPicture pictures={cottage.pictures} look={{ ...look, [part]: option }} />
        </Choice>
      ))}
    </div>
  </section>
);

export const MothPanel = ({ cottage, look, name }: { cottage: Cottage; look: MothLook; name: string }) => {
  useEffect(() => {
    const close = ({ key }: KeyboardEvent): void => {
      if (key === 'Escape') {
        cottage.setMode('visit');
      }
    };

    window.addEventListener('keydown', close);

    return () => window.removeEventListener('keydown', close);
  }, [cottage]);

  return (
    <Panel cottage={cottage} title="Your moth">
      <div className="scroll">
        <label className="field">
          <span>Name</span>
          <input
            type="text"
            placeholder="Moth"
            autoComplete="nickname"
            maxLength={LONGEST_NAME}
            value={name}
            onChange={({ target }) => cottage.setName(target.value)}
          />
        </label>
        <Options cottage={cottage} look={look} title="Body" part="body" options={WARDROBE.bodies} />
        <Options cottage={cottage} look={look} title="Colours" part="palette" options={WARDROBE.palettes} />
        <Options cottage={cottage} look={look} title="Hat" part="hat" options={[null, ...WARDROBE.hats]} />
        <Options cottage={cottage} look={look} title="Holding" part="held" options={[null, ...WARDROBE.held]} />
      </div>
    </Panel>
  );
};
