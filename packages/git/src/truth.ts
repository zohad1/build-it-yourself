import type { Disk } from '../../bench/src/disk.ts';
import { deflate, hexToBytes, inflate, join, sha1, text } from '../../bench/src/tools.ts';
import type { Entry } from './learner.ts';

/**
 * A second, separate Git for the tests. It prepares what a test needs, so that a test of one part
 * never fails because of another part.
 */

export const pathTo = (id: string) => `.git/objects/${id.slice(0, 2)}/${id.slice(2)}`;

export function put(disk: Disk, type: string, content: string | Uint8Array): string {
  const body = join(content);
  const whole = join(`${type} ${body.length}\0`, body);
  const id = sha1(whole);
  disk.write(pathTo(id), deflate(whole));
  return id;
}

export function get(disk: Disk, id: string): Uint8Array {
  const whole = inflate(disk.read(pathTo(id)));
  return whole.slice(whole.indexOf(0) + 1);
}

/** The entries must already be in the right order. */
export const treeOf = (entries: Entry[]): Uint8Array =>
  join(
    ...entries.flatMap(({ name, kind, id }) => [
      `${kind === 'folder' ? 40000 : 100644} ${name}\0`,
      hexToBytes(id),
    ]),
  );

export const ADA = 'Ada <ada@example.com>';

export function commitText(tree: string, parent: string | null, message: string, time: number) {
  const who = `${ADA} ${time} +0000`;
  const from = parent ? `parent ${parent}\n` : '';
  return `tree ${tree}\n${from}author ${who}\ncommitter ${who}\n\n${message}\n`;
}

/** Commits files, given as path and text. Only one level of folders. */
export function putCommit(
  disk: Disk,
  files: Record<string, string>,
  parent: string | null,
  message: string,
  time = 1_700_000_000,
): string {
  const top: Entry[] = [];
  const folders = new Map<string, Entry[]>();
  for (const [path, content] of Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [first = '', second] = path.split('/');
    const id = put(disk, 'blob', content);
    if (second === undefined) top.push({ name: first, kind: 'file', id });
    else {
      const inside = folders.get(first) ?? [];
      folders.set(first, [...inside, { name: second, kind: 'file', id }]);
    }
  }
  for (const [name, inside] of folders) {
    top.push({ name, kind: 'folder', id: put(disk, 'tree', treeOf(inside)) });
  }
  const order = (entry: Entry) => entry.name + (entry.kind === 'folder' ? '/' : '');
  top.sort((a, b) => (order(a) < order(b) ? -1 : 1));
  const tree = put(disk, 'tree', treeOf(top));
  return put(disk, 'commit', commitText(tree, parent, message, time));
}

export const commitBody = (disk: Disk, id: string) => text(get(disk, id));
