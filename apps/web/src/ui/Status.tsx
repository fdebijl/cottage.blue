import type { CottageState } from '../cottage/cottage.ts';

/** Tells the player why nothing happens, and what they can do about it */
export const Status = ({ status, isVisiting }: Pick<CottageState, 'status' | 'isVisiting'>) => {
  switch (status) {
    case 'solo':
    case 'online':
      return null;
    case 'connecting':
      return <p className="card" role="status">{isVisiting ? 'Knocking on the door…' : 'Opening your cottage…'}</p>;
    case 'interrupted':
      return <p className="card" role="status">You lost the connection. Trying to get back in…</p>;
    case 'full':
      return <p className="card" role="status">It is full inside. You can come in as soon as someone leaves.</p>;
    case 'missing':
      return (
        <p className="card" role="alert">
          There is no cottage here. Is the link complete? You can also <a href="/">go home</a>.
        </p>
      );
    case 'outdated':
      return (
        <div className="card question" role="alert">
          <p>There is a new version of cottage.blue.</p>
          <button type="button" className="button" onClick={() => location.reload()}>Reload the page</button>
        </div>
      );
  }
};
