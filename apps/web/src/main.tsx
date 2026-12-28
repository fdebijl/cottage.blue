import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App, type RoomStatus } from './App.tsx';
import './style.css';
import { TestRoom } from './test-room/test-room.ts';

const root = createRoot(document.getElementById('ui')!);

const show = (status: RoomStatus): void => root.render(
  <StrictMode>
    <App status={status} />
  </StrictMode>
);

show('loading');

try {
  show(await TestRoom.create(document.getElementById('stage')!));
} catch (error) {
  console.error(error);
  show('failed');
}
