import type { Lines } from './messages.ts';

/** One part of the program: the learner's own code, or the ready-made part in its place. */
export interface Part {
  names: string[];
  code: string;
}

const rows = (text: string) => text.split('\n').length;

/**
 * Builds the program for the worker: the runtime, then every part in its own scope. The learner's
 * lines stay whole, so that an error can point to the right one.
 */
export function assemble(
  runtime: string,
  parts: Part[],
  current: number,
): { source: string; lines: Lines } {
  let source = `${runtime.trimEnd()}\n`;
  let lines: Lines = { first: 0, last: 0 };
  for (const [i, { names, code }] of parts.entries()) {
    const own = names.map((name) => `${name}:typeof ${name}==='undefined'?undefined:${name}`);
    source += "install((function(){'use strict';\n";
    if (i === current) {
      const first = rows(source);
      lines = { first, last: first + rows(code) - 1 };
    }
    source += `${code}\n;return{${own.join()}}})());\n`;
  }
  return { source, lines };
}
