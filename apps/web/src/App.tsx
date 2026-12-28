import { ServerStatus } from './ServerStatus.tsx';

export const App = () => (
  <main>
    <header className="card">
      <h1>cottage.blue</h1>
      <ServerStatus />
    </header>
  </main>
);
