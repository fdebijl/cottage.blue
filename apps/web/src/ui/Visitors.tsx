import type { CottageState } from '../cottage/cottage.ts';

const countOthers = (count: number): string =>
  (count === 0 ? 'Only you are here' : `You and ${count} ${count === 1 ? 'other' : 'others'}`);

/** Who is in the room. Folded away at first, because the room itself shows most of it. */
export const Visitors = ({ visitors, you }: Pick<CottageState, 'visitors' | 'you'>) => (
  <details className="card visitors">
    <summary>{countOthers(visitors.length - 1)}</summary>
    <ul>
      {visitors.map(({ id, name, role, isAway }) => (
        <li key={id}>
          <bdi>{name}</bdi>
          {id === you && ' (you)'}
          {role === 'owner' && <span className="hint"> · lives here</span>}
          {isAway && <span className="hint"> · lost the connection</span>}
        </li>
      ))}
    </ul>
  </details>
);
