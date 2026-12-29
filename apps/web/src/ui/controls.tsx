import type { ReactNode } from 'react';

import { PixelIcon, type IconName } from './PixelIcon.tsx';

interface IconButtonProps {
  icon: IconName;
  label: string;
  /** The key that does the same */
  shortcut?: string;
  isDisabled?: boolean;
  /** Leave this out for the button that submits a form */
  onClick?: () => void;
}

export const IconButton = ({ icon, label, shortcut, isDisabled = false, onClick }: IconButtonProps) => (
  <button
    type={onClick ? 'button' : 'submit'}
    className="button square"
    aria-label={label}
    title={shortcut ? `${label} (${shortcut})` : label}
    disabled={isDisabled}
    onClick={onClick}
  >
    <PixelIcon name={icon} />
  </button>
);

interface ChoiceProps {
  label: string;
  isChosen: boolean;
  /** Shows the label below the picture, instead of only to screen readers and as a tooltip */
  isLabelled?: boolean;
  onChoose: () => void;
  children: ReactNode;
}

/** A picture to choose something with */
export const Choice = ({ label, isChosen, isLabelled = false, onChoose, children }: ChoiceProps) => (
  <button
    type="button"
    className="choice"
    aria-label={isLabelled ? undefined : label}
    title={isLabelled ? undefined : label}
    aria-pressed={isChosen}
    onClick={onChoose}
  >
    {children}
    {isLabelled && <span>{label}</span>}
  </button>
);

interface SegmentsProps<T extends string> {
  label: string;
  options: Readonly<Record<T, string>>;
  value: T;
  onChange: (value: T) => void;
}

/** A row of buttons of which one is active */
export const Segments = <T extends string>({ label, options, value, onChange }: SegmentsProps<T>) => (
  <div className="segments" role="group" aria-label={label}>
    {(Object.entries(options) as [T, string][]).map(([option, text]) => (
      <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>
        {text}
      </button>
    ))}
  </div>
);
