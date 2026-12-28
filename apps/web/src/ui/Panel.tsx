import { useCallback, type ReactNode } from 'react';

import type { Cottage } from '../cottage/cottage.ts';
import { IconButton } from './controls.tsx';

/** A panel this wide lies below the room instead of next to it, as a share of the window. See the CSS. */
const SHEET = 0.8;

interface PanelProps {
  cottage: Cottage;
  title: string;
  /** Buttons next to the title */
  tools?: ReactNode;
  children: ReactNode;
}

/** Covers a part of the screen, and moves the room into what is left of it */
export const Panel = ({ cottage, title, tools, children }: PanelProps) => {
  const measure = useCallback((panel: HTMLElement) => {
    const update = (): void => {
      const { left, top, width } = panel.getBoundingClientRect();

      cottage.setInsets(width > window.innerWidth * SHEET
        ? { right: 0, bottom: window.innerHeight - top }
        : { right: window.innerWidth - left, bottom: 0 });
    };
    const observer = new ResizeObserver(update);

    observer.observe(panel);
    window.addEventListener('resize', update);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      cottage.setInsets({ right: 0, bottom: 0 });
    };
  }, [cottage]);

  return (
    <section ref={measure} className="panel" aria-label={title}>
      <header>
        <h2>{title}</h2>
        {tools}
        <IconButton icon="close" label="Done" shortcut="Esc" onClick={() => cottage.setMode('visit')} />
      </header>
      {children}
    </section>
  );
};
