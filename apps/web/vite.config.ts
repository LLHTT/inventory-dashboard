import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vite';

/** The root `.env`, where the API reads its settings; empty when there is none. */
function localSettings() {
  const file = new URL('../../.env', import.meta.url);
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
}

const settings = localSettings();
// As for the API, a variable of the shell comes before the file.
const apiPort =
  process.env.API_PORT ||
  process.env.PORT ||
  settings.API_PORT ||
  settings.PORT ||
  '3000';
/** The local API: `pnpm --filter api start`. One address for the app and the API. */
const proxy = { '/api': `http://127.0.0.1:${apiPort}` };

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // The public folder holds only the mock's service worker (docs/adr/0013).
  publicDir: mode === 'mock' ? 'public' : false,
  server: { proxy },
}));
