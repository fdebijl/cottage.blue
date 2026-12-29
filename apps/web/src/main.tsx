import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App, type Progress } from './App.tsx';
import { Cottage } from './cottage/cottage.ts';
import './style.css';

const root = createRoot(document.getElementById('ui')!);

const show = (progress: Progress): void => root.render(
  <StrictMode>
    <App progress={progress} />
  </StrictMode>
);

show('loading');

try {
  show(await Cottage.create(document.getElementById('stage')!));
} catch (error) {
  console.error(error);
  show('failed');
}
