import { useState } from 'react';

import { ServerStatus } from './ServerStatus.tsx';
import { DEFAULT_SETTINGS, type Settings, type TestRoom } from './test-room/test-room.ts';
import { TestPanel } from './test-room/TestPanel.tsx';

export type RoomStatus = 'loading' | 'failed' | TestRoom;

const RoomControls = ({ room }: { room: TestRoom }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const change = (changes: Partial<Settings>): void => {
    const next = { ...settings, ...changes };

    setSettings(next);
    room.apply(next).catch(console.error);
  };

  return <TestPanel room={room} settings={settings} onChange={change} />;
};

export const App = ({ status }: { status: RoomStatus }) => (
  <main>
    <header className="card">
      <h1>cottage.blue</h1>
      <ServerStatus />
    </header>
    {status === 'loading' && <p className="card" role="status">Opening the room…</p>}
    {status === 'failed' && (
      <p className="card" role="alert">The room could not be drawn. Your browser may not support WebGL.</p>
    )}
    {typeof status === 'object' && <RoomControls room={status} />}
  </main>
);
