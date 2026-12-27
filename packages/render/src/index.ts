// Lets Pixi run under a Content-Security-Policy without 'unsafe-eval'
import 'pixi.js/unsafe-eval';

import { Application } from 'pixi.js';

const GRASS = '#b1b169';

export const createStage = async (container: HTMLElement): Promise<Application> => {
  const app = new Application();

  await app.init({ background: GRASS, resizeTo: container, antialias: false });
  container.append(app.canvas);

  return app;
};
