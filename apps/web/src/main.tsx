import { createStage } from '@cottage/render';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App.tsx';
import './style.css';

createRoot(document.getElementById('ui')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

await createStage(document.getElementById('stage')!);
