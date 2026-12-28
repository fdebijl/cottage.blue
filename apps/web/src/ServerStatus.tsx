import { useEffect, useState } from 'react';

type Status = 'connecting' | 'online' | 'offline';

export const ServerStatus = () => {
  const [status, setStatus] = useState<Status>('connecting');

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

  return <p role="status">Server: {status}</p>;
};
