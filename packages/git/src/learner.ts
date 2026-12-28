/** The functions that the learner writes. Tests and the shell find them as globals. */

export interface Entry {
  name: string;
  kind: 'file' | 'folder';
  id: string;
}

export interface Commit {
  tree: string;
  parent: string | null;
  author: string;
  time: number;
  message: string;
}

export type Remote = (path: string) => Uint8Array;

export interface Learner {
  wrap(type: string, content: string | Uint8Array): Uint8Array;
  nameOf(type: string, content: string | Uint8Array): string;
  pathOf(id: string): string;
  store(type: string, content: string | Uint8Array): string;
  load(id: string): { type: string; content: Uint8Array };
  storeTree(entries: Entry[]): string;
  loadTree(id: string): Entry[];
  snapshot(folder?: string): string;
  init(): void;
  readHead(): { branch: string; commit: string | null };
  moveHead(id: string): void;
  commit(message: string, author: string, time: number): string;
  readCommit(id: string): Commit;
  history(): (Commit & { id: string })[];
  filesOf(tree: string, folder?: string): Record<string, string>;
  status(): { added: string[]; changed: string[]; deleted: string[] };
  branch(name: string): void;
  switchTo(name: string): void;
  clone(remote: Remote): void;
}

export const me = globalThis as unknown as Learner;
