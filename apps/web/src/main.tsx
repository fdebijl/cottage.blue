import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App, type Status } from './App.tsx';
import { Cottage } from './cottage/cottage.ts';
import './style.css';

const root = createRoot(document.getElementById('ui')!);

const show = (status: Status): void => root.render(
  <StrictMode>
    <App status={status} />
  </StrictMode>
);

show('loading');

try {
  show(await Cottage.create(document.getElementById('stage')!));
} catch (error) {
  console.error(error);
  show('failed');
}
