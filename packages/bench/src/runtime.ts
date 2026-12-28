import { createDisk, type Disk, type Files } from './disk.ts';
import { Mismatch } from './expect.ts';
import type { Lines, Message, Order, Problem } from './messages.ts';
import { show } from './show.ts';
import * as tools from './tools.ts';

/** Runs inside the worker, next to the learner's code. Nothing here can reach the page. */

export interface Test {
  name: string;
  run: (disk: Disk) => void;
}

export interface Track {
  /** For each step, the functions that it needs. */
  steps: { names: string[]; tests: Test[] }[];
  shell: (line: string, disk: Disk, now: number) => string;
}

const MOST_LOGS = 100;
const world = globalThis as unknown as Record<string, unknown>;
const post = (message: Message) => postMessage(message);

let logs: string[] = [];
const log = (...values: unknown[]) => {
  if (logs.length < MOST_LOGS) logs.push(values.map((value) => show(value)).join(' '));
};

/** The first line of the learner's code that took part in an error. */
function lineOf(error: Error, { first, last }: Lines): number | undefined {
  for (const [, row] of (error.stack ?? '').matchAll(/:(\d+):\d+\)?$/gm)) {
    const line = Number(row);
    if (line >= first && line <= last) return line - first + 1;
  }
  return undefined;
}

function problemOf(error: unknown, lines: Lines): Problem {
  if (!(error instanceof Error)) return { message: `The code threw ${show(error)}` };
  const { message } = error;
  if (error instanceof Mismatch) return { message, got: error.got, expected: error.expected };
  const isOwn = error.constructor === Error;
  const line = lineOf(error, lines);
  return { message: isOwn ? message : `${error.name}: ${message}`, ...(line && { line }) };
}

export function start(track: Track): void {
  let files: Files = new Map();
  let disk = createDisk(files);
  const useFiles = (next: Files) => {
    files = next;
    disk = createDisk(files);
    world.disk = disk;
    logs = [];
  };
  Object.assign(world, tools);
  // console.table and others are rare, and would do nothing useful here.
  world.console = { log, info: log, warn: log, error: log, debug: log };
  /** Called after each part of the learner, with its functions. */
  world.install = (functions: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(functions)) if (value) world[name] = value;
  };
  useFiles(files);

  addEventListener('message', ({ data }: MessageEvent<Order>) => {
    if (data.kind === 'shell') {
      useFiles(data.files);
      let output = '';
      let problem: Problem | undefined;
      try {
        output = track.shell(data.line, disk, data.now);
      } catch (error) {
        problem = problemOf(error, data.lines);
      }
      post({ kind: 'shell', output, logs, files, ...(problem && { problem }) });
    } else {
      const { names, tests } = track.steps[data.step] as Track['steps'][number];
      for (const [index, { name, run }] of tests.entries()) {
        post({ kind: 'start', index, name });
        useFiles(new Map());
        let problem: Problem | undefined;
        try {
          const lost = names.find((name) => typeof world[name] !== 'function');
          if (lost) throw new Error(`There is no function called ${lost}()`);
          run(disk);
        } catch (error) {
          problem = problemOf(error, data.lines);
        }
        post({ kind: 'result', index, logs, files, ...(problem && { problem }) });
      }
    }
    post({ kind: 'end' });
  });
}
