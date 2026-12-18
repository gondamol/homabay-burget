import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
    // NOTE: never expose secrets (e.g. GEMINI_API_KEY) to the client via `define`
    // or VITE_* env vars. Gemini calls go through the server function in api/gemini.ts.
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
