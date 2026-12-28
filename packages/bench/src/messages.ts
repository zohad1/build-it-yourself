import type { Files } from './disk.ts';

/** What the page and the workbench say to each other. */

export type Order =
  | { kind: 'test'; step: number; lines: Lines }
  | { kind: 'shell'; line: string; files: Files; now: number; lines: Lines };

/** Where the learner's code is in the whole program. */
export interface Lines {
  first: number;
  last: number;
}

export interface Problem {
  message: string;
  /** The line in the learner's own code, starting at 1. */
  line?: number;
  got?: string;
  expected?: string;
}

export type Message =
  /** Test `index` begins. If nothing follows, it runs forever. */
  | { kind: 'start'; index: number; name: string }
  | { kind: 'result'; index: number; problem?: Problem; logs: string[]; files: Files }
  | { kind: 'shell'; output: string; problem?: Problem; logs: string[]; files: Files }
  | { kind: 'end' }
  /** The code cannot even be read. */
  | { kind: 'broken'; message: string; line: number };
