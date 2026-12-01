import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** The local API: `pnpm --filter api start`. One address for the app and the API. */
const proxy = { '/api': `http://127.0.0.1:${process.env.API_PORT || '3000'}` };

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // The public folder holds only the mock's service worker (docs/adr/0013).
  publicDir: mode === 'mock' ? 'public' : false,
  server: { proxy },
}));
