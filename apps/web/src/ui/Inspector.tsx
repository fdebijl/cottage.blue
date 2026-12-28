import { isOnWall, type Item } from '@cottage/core';

import type { Cottage } from '../cottage/cottage.ts';
import { Choice } from './controls.tsx';
import { toLabel } from './labels.ts';
import { ItemPicture } from './pictures.tsx';
import { PixelIcon } from './PixelIcon.tsx';

/** What the player can do with the item they selected */
export const Inspector = ({ cottage, item }: { cottage: Cottage; item: Item }) => {
  const { furniture, fixtures } = cottage.catalogue;
  const isFixture = isOnWall(item);
  const { variants } = (isFixture ? fixtures : furniture)[item.type]!;

  return (
    <section className="inspector" aria-label={toLabel(item.type)}>
      <h3>{toLabel(item.type)}</h3>
      <p className="hint">Drag it to another place{isFixture ? ' or to the other wall' : ''}.</p>
      <div className="choices" role="group" aria-label="Colour">
        {Object.keys(variants).map((variant) => (
          <Choice
            key={variant}
            label={toLabel(variant)}
            isChosen={item.variant === variant}
            isLabelled
            onChoose={() => cottage.recolour(variant)}
          >
            <span className="picture">
              <ItemPicture pictures={cottage.pictures} type={item.type} variant={variant} />
            </span>
          </Choice>
        ))}
      </div>
      <div className="actions">
        {!isFixture && (
          <button type="button" className="button" title="Turn (R)" onClick={() => cottage.turn()}>
            <PixelIcon name="turn" /> Turn
          </button>
        )}
        <button type="button" className="button" title="Put away (Delete)" onClick={() => cottage.putAway()}>
          <PixelIcon name="putAway" /> Put away
        </button>
        <button type="button" className="button" title="Done (Esc)" onClick={() => cottage.deselect()}>Done</button>
      </div>
    </section>
  );
};
