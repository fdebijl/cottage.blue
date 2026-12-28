import { HATS, MOTH_BODIES, MOTH_PALETTES, type MothLook } from '@cottage/art';
import { useEffect, useState } from 'react';

import { furniture } from './furniture.ts';
import type { Settings, TestRoom } from './test-room.ts';

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}

const Choice = <T extends string>({ label, value, options, onChange }: ChoiceProps<T>) => (
  <label>
    {label}
    <select value={value} onChange={({ target }) => onChange(target.value as T)}>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  </label>
);

const REVEAL_MODES = ['off', 'outline', 'fade'] as const;

const NOTHING = 'nothing';

const orNothing = <T extends string>(value: T | typeof NOTHING): T | null => (value === NOTHING ? null : value);

const keysOf = <T extends object>(object: T) => Object.keys(object) as (keyof T & string)[];

const Performance = ({ room }: { room: TestRoom }) => {
  const [stats, setStats] = useState(room.stats);

  useEffect(() => {
    const timer = setInterval(() => setStats(room.stats), 500);

    return () => clearInterval(timer);
  }, [room]);

  return (
    <dl>
      <dt>Frames per second</dt>
      <dd>{stats.framesPerSecond.toFixed(0)}</dd>
      <dt>Slowest frame</dt>
      <dd>{stats.slowestFrame.toFixed(0)} ms</dd>
      <dt>Work per frame</dt>
      <dd>{stats.work.toFixed(1)} ms</dd>
      <dt>Scale</dt>
      <dd>{stats.scale}× on a {Number(stats.pixelRatio.toFixed(2))}× screen</dd>
    </dl>
  );
};

interface TestPanelProps {
  room: TestRoom;
  settings: Settings;
  onChange: (changes: Partial<Settings>) => void;
}

/** Switches for judging the renderer on a real device. Goes away once there is an editor. */
export const TestPanel = ({ room, settings, onChange }: TestPanelProps) => {
  const { look } = settings;
  const changeLook = (changes: Partial<MothLook>): void => onChange({ look: { ...look, ...changes } });

  return (
    <details className="card">
      <summary>Test panel</summary>
      <Choice
        label="Moth"
        value={look.body}
        options={keysOf(MOTH_BODIES)}
        onChange={(body) => changeLook({ body, palette: MOTH_BODIES[body].palette })}
      />
      <Choice
        label="Colours"
        value={look.palette}
        options={keysOf(MOTH_PALETTES)}
        onChange={(palette) => changeLook({ palette })}
      />
      <Choice
        label="Hat"
        value={look.hat ?? NOTHING}
        options={[NOTHING, ...keysOf(HATS)]}
        onChange={(hat) => changeLook({ hat: orNothing(hat) })}
      />
      <Choice
        label="Holding"
        value={look.held ?? NOTHING}
        options={[NOTHING, 'mug', 'strawberry']}
        onChange={(held) => changeLook({ held: orNothing(held) })}
      />
      <Choice
        label="Sofas"
        value={settings.sofaColour}
        options={keysOf(furniture.manifest.furniture.sofa!.variants)}
        onChange={(sofaColour) => onChange({ sofaColour })}
      />
      <Choice
        label="Camera"
        value={settings.camera}
        options={['auto', 'room', 'follow']}
        onChange={(camera) => onChange({ camera })}
      />
      <Choice
        label="Hidden moth"
        value={settings.reveal.moth}
        options={REVEAL_MODES}
        onChange={(moth) => onChange({ reveal: { ...settings.reveal, moth } })}
      />
      <Choice
        label="Hidden furniture"
        value={settings.reveal.furniture}
        options={REVEAL_MODES}
        onChange={(furnitureMode) => onChange({ reveal: { ...settings.reveal, furniture: furnitureMode } })}
      />
      <label>
        Eight moths
        <input
          type="checkbox"
          checked={settings.isCrowded}
          onChange={({ target }) => onChange({ isCrowded: target.checked })}
        />
      </label>
      <Performance room={room} />
    </details>
  );
};
