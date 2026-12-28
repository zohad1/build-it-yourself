import type { Files } from '@build-it/bench';
import { show } from '@build-it/bench/show';
import { inflate, text } from '@build-it/bench/tools';
import { zipSync } from 'fflate';

/** Looks into a repository from outside, to show it. */

const OBJECT = /^\.git\/objects\/([0-9a-f]{2})\/([0-9a-f]{38})$/;

export interface Shown {
  path: string;
  /** What it is, if it is something of Git. */
  type: string;
  content: string;
}

function open(raw: Uint8Array): Uint8Array | null {
  try {
    return inflate(raw);
  } catch {
    return null;
  }
}

/** All files, own files first. Objects of Git are unpacked, so that people can read them. */
export function look(files: Files): Shown[] {
  return [...files]
    .map(([path, raw]) => {
      const content = OBJECT.test(path) ? open(raw) : raw;
      if (!content) return { path, type: 'cannot be unpacked', content: show(raw) };
      const type = OBJECT.test(path) ? text(content.slice(0, 12)).split(' ')[0] : '';
      return { path, type: type ?? '', content: show(content) };
    })
    .sort((a, b) => order(a.path) - order(b.path) || (a.path < b.path ? -1 : 1));
}

const order = (path: string) => (OBJECT.test(path) ? 2 : path.startsWith('.git/') ? 1 : 0);

/** The commits of the branch that is used now, newest first. Nothing if they cannot be read. */
export function stations(files: Files): { id: string; message: string }[] {
  const read = (path: string) => text(files.get(path) ?? new Uint8Array());
  const found: { id: string; message: string }[] = [];
  let id = read(`.git/${read('.git/HEAD').trim().slice(5)}`).trim();
  while (id && found.length < 200) {
    const raw = files.get(`.git/objects/${id.slice(0, 2)}/${id.slice(2)}`);
    const body = text((raw && open(raw)) ?? new Uint8Array());
    if (!body) break;
    const message = body.slice(body.indexOf('\n\n') + 2).split('\n')[0] ?? '';
    found.push({ id, message });
    id = /^parent ([0-9a-f]{40})$/m.exec(body)?.[1] ?? '';
  }
  return found;
}

export function download(files: Files, name: string): void {
  const entries = [...files].map(([path, content]) => [`${name}/${path}`, content]);
  const zip = new Blob([zipSync(Object.fromEntries(entries))], { type: 'application/zip' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(zip);
  link.download = `${name}.zip`;
  link.click();
  URL.revokeObjectURL(link.href);
}
