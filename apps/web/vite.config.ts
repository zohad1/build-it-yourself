import { buildRuntime } from '@build-it/git/build';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Also in vercel.json. Blob workers are needed for the learner's code. They are only started inside
 * sandbox.html, which has a stricter policy of its own.
 */
const headers = {
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

/** Gives the page the program that runs next to the learner's code, as a text. */
function runtime(): Plugin {
  const name = 'virtual:runtime';
  return {
    name: 'runtime',
    resolveId: (id) => (id === name ? `\0${name}` : undefined),
    load: async (id) =>
      id === `\0${name}` ? `export default ${JSON.stringify(await buildRuntime())}` : undefined,
  };
}

export default defineConfig({
  plugins: [react(), runtime()],
  build: { assetsInlineLimit: 0 },
  preview: { headers },
});
