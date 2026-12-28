import { useEffect, useState } from 'react';

import type { Cottage } from '../cottage/cottage.ts';

/** How smoothly the room runs on this device. Open the page with `?stats` to see it. */
export const Performance = ({ cottage }: { cottage: Cottage }) => {
  const [stats, setStats] = useState(cottage.stats);

  useEffect(() => {
    const timer = setInterval(() => setStats(cottage.stats), 500);

    return () => clearInterval(timer);
  }, [cottage]);

  return (
    <dl className="card">
      <dt>Frames per second</dt>
      <dd>{stats.framesPerSecond.toFixed(0)}</dd>
      <dt>Slowest frame</dt>
      <dd>{stats.slowestFrame.toFixed(0)} ms</dd>
      <dt>Work per frame</dt>
      <dd>{stats.work.toFixed(1)} ms</dd>
      <dt>Scale</dt>
      <dd>{stats.scale}× on a {Number(stats.pixelRatio.toFixed(2))}× screen</dd>
    </dl>
  );
};
