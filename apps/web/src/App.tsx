import { useSyncExternalStore } from 'react';

import type { Cottage } from './cottage/cottage.ts';
import { Bubbles } from './ui/Bubbles.tsx';
import { Chat } from './ui/Chat.tsx';
import { DecoratePanel } from './ui/DecoratePanel.tsx';
import { Invite } from './ui/Invite.tsx';
import { MothPanel } from './ui/MothPanel.tsx';
import { Notice } from './ui/Notice.tsx';
import { Performance } from './ui/Performance.tsx';
import { PixelIcon } from './ui/PixelIcon.tsx';
import { Status } from './ui/Status.tsx';
import { Visitors } from './ui/Visitors.tsx';

/** Whether there is a room to show yet */
export type Progress = 'loading' | 'failed' | Cottage;

const showsStats = new URLSearchParams(location.search).has('stats');

const Game = ({ cottage }: { cottage: Cottage }) => {
  const state = useSyncExternalStore(cottage.subscribe, cottage.getState);
  const { status, isVisiting, role, mode, look, name, visitors, visitorLimit, you, invitation, isSaved, notice } = state;
  const isInside = visitors.length > 0;
  const isShared = status !== 'solo' && isInside;

  return (
    <>
      <Bubbles cottage={cottage} state={state} />
      <div className="corner">
        <header className="card">
          <h1>cottage.blue</h1>
        </header>
        {isShared && <Visitors visitors={visitors} you={you} />}
        <Status status={status} isVisiting={isVisiting} />
        {showsStats && <Performance cottage={cottage} />}
      </div>
      {mode === 'visit' && isInside && (
        <nav>
          {isVisiting && <a className="button" href="/"><PixelIcon name="home" /> Go home</a>}
          {!isVisiting && role === 'owner' && <Invite cottage={cottage} invitation={invitation} visitorLimit={visitorLimit} />}
          {role === 'owner' && (
            <button type="button" className="button" onClick={() => cottage.setMode('decorate')}>
              <PixelIcon name="brush" /> Decorate
            </button>
          )}
          <button type="button" className="button" onClick={() => cottage.setMode('dress')}>
            <PixelIcon name="moth" /> Your moth
          </button>
        </nav>
      )}
      {isShared && <Chat key={String(mode === 'decorate')} cottage={cottage} state={state} isInTheWay={mode === 'decorate'} />}
      {mode === 'decorate' && <DecoratePanel cottage={cottage} state={state} />}
      {mode === 'dress' && <MothPanel cottage={cottage} look={look} name={name} />}
      <div className="notices" role="status">
        {!isSaved && <p className="card notice">Your browser did not let us save this. It will be gone when you leave.</p>}
        {notice && <Notice key={notice.number} text={notice.text} />}
      </div>
    </>
  );
};

export const App = ({ progress }: { progress: Progress }) => (
  <main>
    {typeof progress === 'object' ? <Game cottage={progress} /> : (
      <div className="corner">
        <header className="card">
          <h1>cottage.blue</h1>
        </header>
        {progress === 'loading' && <p className="card" role="status">Opening the room…</p>}
        {progress === 'failed' && (
          <p className="card" role="alert">The room could not be drawn. Your browser may not support WebGL.</p>
        )}
      </div>
    )}
  </main>
);
