import { useSyncExternalStore } from 'react';

import type { Cottage } from './cottage/cottage.ts';
import { DecoratePanel } from './ui/DecoratePanel.tsx';
import { MothPanel } from './ui/MothPanel.tsx';
import { Notice } from './ui/Notice.tsx';
import { Performance } from './ui/Performance.tsx';
import { PixelIcon } from './ui/PixelIcon.tsx';
import { ServerStatus } from './ui/ServerStatus.tsx';

export type Status = 'loading' | 'failed' | Cottage;

const showsStats = new URLSearchParams(location.search).has('stats');

const Controls = ({ cottage }: { cottage: Cottage }) => {
  const state = useSyncExternalStore(cottage.subscribe, cottage.getState);
  const { mode, look, isSaved, notice } = state;

  return (
    <>
      {mode === 'visit' && (
        <nav>
          <button type="button" className="button" onClick={() => cottage.setMode('decorate')}>
            <PixelIcon name="brush" /> Decorate
          </button>
          <button type="button" className="button" onClick={() => cottage.setMode('dress')}>
            <PixelIcon name="moth" /> Your moth
          </button>
        </nav>
      )}
      {mode === 'decorate' && <DecoratePanel cottage={cottage} state={state} />}
      {mode === 'dress' && <MothPanel cottage={cottage} look={look} />}
      <div className="notices" role="status">
        {!isSaved && <p className="card notice">Your browser did not let us save this. It will be gone when you leave.</p>}
        {notice && <Notice key={notice.number} text={notice.text} />}
      </div>
    </>
  );
};

export const App = ({ status }: { status: Status }) => (
  <main>
    <div className="corner">
      <header className="card">
        <h1>cottage.blue</h1>
        <ServerStatus />
      </header>
      {status === 'loading' && <p className="card" role="status">Opening the room…</p>}
      {status === 'failed' && (
        <p className="card" role="alert">The room could not be drawn. Your browser may not support WebGL.</p>
      )}
      {typeof status === 'object' && showsStats && <Performance cottage={status} />}
    </div>
    {typeof status === 'object' && <Controls cottage={status} />}
  </main>
);
