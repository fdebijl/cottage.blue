import { useEffect, useState } from 'react';

type ServerStatus = 'connecting' | 'online' | 'offline';

export const App = () => {
  const [status, setStatus] = useState<ServerStatus>('connecting');

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/health', { signal: controller.signal })
      .then((response) => setStatus(response.ok ? 'online' : 'offline'))
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus('offline');
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>cottage.blue</h1>
      <p role="status">Server: {status}</p>
    </main>
  );
};
