import { useCallback, type ReactNode } from 'react';

import type { Cottage, CottageState } from '../cottage/cottage.ts';

interface AboveProps {
  cottage: Cottage;
  /** The visitor whose head this belongs above */
  visitor: string;
  className: string;
  children: ReactNode;
}

const Above = ({ cottage, visitor, className, children }: AboveProps) => {
  const anchor = useCallback((element: HTMLDivElement) => cottage.anchor(element, visitor), [cottage, visitor]);

  return <div ref={anchor} className={className}>{children}</div>;
};

/** What visitors say, above their heads, and the name of the one that the player points at. The chat says it too. */
export const Bubbles = ({ cottage, state }: { cottage: Cottage; state: CottageState }) => {
  const { bubbles, visitors, met } = state;
  const nameless = visitors.find(({ id }) => id === met && !bubbles.some(({ by }) => by === id));

  return (
    <div className="bubbles" aria-hidden="true">
      {bubbles.map(({ number, by, name, text }) => (
        <Above key={number} cottage={cottage} visitor={by} className="bubble">
          {by !== state.you && <b><bdi>{name}</bdi></b>}
          <bdi>{text}</bdi>
        </Above>
      ))}
      {nameless && (
        <Above key={nameless.id} cottage={cottage} visitor={nameless.id} className="bubble name">
          <bdi>{nameless.name}</bdi>
        </Above>
      )}
    </div>
  );
};
