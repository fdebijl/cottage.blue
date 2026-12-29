import { findItem } from '@cottage/core';
import { useEffect, useState } from 'react';

import type { Cottage, CottageState } from '../cottage/cottage.ts';
import { IconButton, Segments } from './controls.tsx';
import { Inspector } from './Inspector.tsx';
import { ItemsTab } from './ItemsTab.tsx';
import { PaintTab } from './PaintTab.tsx';
import { Panel } from './Panel.tsx';

const TABS = { furniture: 'Furniture', walls: 'Doors & walls', paint: 'Paint' } as const;

export const DecoratePanel = ({ cottage, state }: { cottage: Cottage; state: CottageState }) => {
  const [tab, setTab] = useState<keyof typeof TABS>('furniture');
  const { room, selected, canUndo, canRedo, isZoomedOut } = state;
  const item = selected === null ? undefined : findItem(room, selected);

  useEffect(() => {
    const press = (event: KeyboardEvent): void => {
      // Someone can chat while they decorate, and an R is not always meant for the sofa
      if (!(event.target instanceof HTMLInputElement) && cottage.press(event)) {
        event.preventDefault();
      }
    };

    window.addEventListener('keydown', press);

    return () => window.removeEventListener('keydown', press);
  }, [cottage]);

  const tools = (
    <>
      <span className="zoom">
        <IconButton
          icon={isZoomedOut ? 'zoomIn' : 'zoomOut'}
          label={isZoomedOut ? 'Zoom in' : 'Show the whole room'}
          onClick={() => cottage.setZoomedOut(!isZoomedOut)}
        />
      </span>
      <IconButton icon="undo" label="Undo" shortcut="Ctrl Z" isDisabled={!canUndo} onClick={() => cottage.undo()} />
      <IconButton icon="redo" label="Redo" shortcut="Ctrl Shift Z" isDisabled={!canRedo} onClick={() => cottage.redo()} />
    </>
  );

  return (
    <Panel cottage={cottage} title="Decorate" tools={tools}>
      {item && <Inspector cottage={cottage} item={item} />}
      <div className="tray">
        <Segments label="What to decorate with" options={TABS} value={tab} onChange={setTab} />
        <div className="scroll" key={tab}>
          {tab === 'furniture' && <ItemsTab cottage={cottage} room={room} types={cottage.catalogue.furniture} />}
          {tab === 'walls' && <ItemsTab cottage={cottage} room={room} types={cottage.catalogue.fixtures} />}
          {tab === 'paint' && <PaintTab cottage={cottage} room={room} />}
        </div>
      </div>
    </Panel>
  );
};
