/** A disk in memory. Folders exist as long as something is in them, just like in Git. */
export type Files = Map<string, Uint8Array>;

export interface Disk {
  read(path: string): Uint8Array;
  write(path: string, content: string | Uint8Array): void;
  remove(path: string): void;
  exists(path: string): boolean;
  isFolder(path: string): boolean;
  /** The names in a folder, sorted. `''` is the top. */
  list(folder?: string): string[];
}

function check(path: string): string {
  if (typeof path !== 'string') throw new TypeError('A path must be a text');
  if (path.split('/').some((part) => part === '' || part === '.' || part === '..')) {
    throw new Error(`"${path}" is not a good path. Write it like "folder/file.txt"`);
  }
  return path;
}

export function createDisk(files: Files): Disk {
  const inside = (folder: string) => (folder === '' ? '' : `${check(folder)}/`);
  const disk: Disk = {
    read(path) {
      const content = files.get(check(path));
      if (content) return content.slice();
      throw new Error(disk.isFolder(path) ? `"${path}" is a folder` : `There is no file "${path}"`);
    },
    write(path, content) {
      const isText = typeof content === 'string';
      if (!isText && !(content instanceof Uint8Array)) {
        throw new TypeError(`"${path}" can only get text or bytes`);
      }
      if (disk.isFolder(check(path))) throw new Error(`"${path}" is a folder`);
      files.set(path, isText ? new TextEncoder().encode(content) : content.slice());
    },
    remove(path) {
      if (!files.delete(check(path))) throw new Error(`There is no file "${path}"`);
    },
    exists: (path) => files.has(check(path)) || disk.isFolder(path),
    isFolder: (path) => {
      const start = inside(path);
      return [...files.keys()].some((file) => file.startsWith(start));
    },
    list(folder = '') {
      const start = inside(folder);
      const names = [...files.keys()]
        .filter((file) => file.startsWith(start))
        .map((file) => file.slice(start.length).split('/')[0] as string);
      return [...new Set(names)].sort();
    },
  };
  return disk;
}
