import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    // Sprites are fetched, and the Content-Security-Policy does not allow fetching data: URLs
    assetsInlineLimit: 0
  },
  server: {
    proxy: {
      '/api': { target: 'http://localhost:2567', ws: true }
    }
  }
});
