import type { Files, Part, Problem } from '@build-it/bench';
import { STEPS } from '@build-it/git';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { run } from '../lib/run.ts';

export interface Result {
  name: string;
  state: 'running' | 'good' | 'bad';
  problem?: Problem;
  logs: string[];
  files: Files;
}

interface Session {
  /** What is in the editor, for each step. */
  drafts: Record<string, string>;
  /** The last code that passed every test. Later steps and the shell use it. */
  kept: Record<string, string>;
  /** How many hints are open. */
  hints: Record<string, number>;
  /** Results of the step that was run last. */
  ran: string | null;
  results: Result[];
  /** The code could not even be read. */
  broken: Problem | null;
  isRunning: boolean;
  write: (id: string, code: string) => void;
  openHint: (id: string) => void;
  test: (id: string) => Promise<void>;
}

/** The learner's own parts. Where one is missing, ours is used. */
export function partsOf(kept: Record<string, string>): Part[] {
  return STEPS.map(({ id, names, solution }) => ({ names, code: kept[id] ?? solution }));
}

export const codeOf = (drafts: Record<string, string>, id: string) =>
  drafts[id] ?? STEPS.find((step) => step.id === id)?.starter ?? '';

export const useSession = create<Session>()(
  persist(
    (set, get) => ({
      drafts: {},
      kept: {},
      hints: {},
      ran: null,
      results: [],
      broken: null,
      isRunning: false,

      write: (id, code) => set(({ drafts }) => ({ drafts: { ...drafts, [id]: code } })),
      openHint: (id) => set(({ hints }) => ({ hints: { ...hints, [id]: (hints[id] ?? 0) + 1 } })),

      test: async (id) => {
        if (get().isRunning) return;
        const step = STEPS.findIndex((step) => step.id === id);
        const { names } = STEPS[step] as (typeof STEPS)[number];
        const code = codeOf(get().drafts, id);
        const parts = [...partsOf(get().kept).slice(0, step), { names, code }];
        set({ ran: id, results: [], broken: null, isRunning: true });

        const change = (index: number, result: Partial<Result>) =>
          set(({ results }) => ({
            results: results.map((old, i) => (i === index ? { ...old, ...result } : old)),
          }));
        const isDone = await run(parts, step, { kind: 'test', step }, (message) => {
          if (message.kind === 'start') {
            const { name } = message;
            const fresh: Result = { name, state: 'running', logs: [], files: new Map() };
            set(({ results }) => ({ results: [...results, fresh] }));
          } else if (message.kind === 'result') {
            const { index, problem, logs, files } = message;
            const state = problem ? 'bad' : 'good';
            change(index, { state, logs, files, ...(problem && { problem }) });
          } else if (message.kind === 'broken') {
            set({ broken: { message: message.message, line: message.line } });
          }
        });
        if (!isDone) {
          const message = 'This took too long. Is there a loop that never ends?';
          change(get().results.length - 1, { state: 'bad', problem: { message } });
        }
        const { results, broken } = get();
        const isGood = !broken && results.length > 0 && results.every((r) => r.state === 'good');
        set(({ kept }) => ({ isRunning: false, ...(isGood && { kept: { ...kept, [id]: code } }) }));
      },
    }),
    {
      name: 'build-it-git',
      partialize: ({ drafts, kept, hints }) => ({ drafts, kept, hints }),
    },
  ),
);
