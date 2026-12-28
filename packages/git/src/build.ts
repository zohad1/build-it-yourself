import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/** The runtime as one classic script, as text. */
export async function buildRuntime(): Promise<string> {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('./runtime.ts', import.meta.url))],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    target: 'es2023',
    legalComments: 'none',
  });
  return outputFiles[0]?.text ?? '';
}
