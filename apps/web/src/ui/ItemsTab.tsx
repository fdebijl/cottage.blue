import { countPlaced, defaultVariant, type Coloured, type Room } from '@cottage/core';

import type { Cottage } from '../cottage/cottage.ts';
import { toLabel } from './labels.ts';
import { ItemPicture } from './pictures.tsx';

interface ItemsTabProps {
  cottage: Cottage;
  room: Room;
  types: Readonly<Record<string, Coloured>>;
}

/** Everything the player owns, to put in the room */
export const ItemsTab = ({ cottage, room, types }: ItemsTabProps) => (
  <div className="items">
    {Object.entries(types).map(([name, type]) => {
      const owned = cottage.inventory.countOf(name);
      const placed = countPlaced(room, name);

      const label = toLabel(name);
      const count = owned === Infinity ? `${placed} placed` : `${placed} of ${owned} placed`;

      return owned > 0 && (
        <div key={name} className="item">
          <button type="button" disabled={placed >= owned} title="Put one in the room" onClick={() => cottage.add(name)}>
            <span className="picture">
              <ItemPicture pictures={cottage.pictures} type={name} variant={defaultVariant(type)} />
            </span>
            {label}
          </button>
          <button
            type="button"
            className="count"
            disabled={!placed}
            title="Select it in the room"
            aria-label={`${label}: ${count}. Select it in the room.`}
            onClick={() => cottage.selectNext(name)}
          >
            {count}
          </button>
        </div>
      );
    })}
  </div>
);
