import { start } from '../../bench/src/runtime.ts';
import { shell } from './shell.ts';
import { STEPS } from './steps.ts';
import { TESTS } from './tests.ts';

/** Becomes one file, which runs inside the worker. */
start({
  steps: STEPS.map(({ id, names }) => ({ names, tests: TESTS[id] ?? [] })),
  shell,
});
