import type { Disk } from '../../bench/src/disk.ts';
import { text } from '../../bench/src/tools.ts';
import hello from './hello.json' with { type: 'json' };
import { me } from './learner.ts';

/** A small command line on top of the learner's Git. */

const YOU = 'You <you@example.com>';

/** Splits at spaces, but not inside quotes. */
export const split = (line: string): string[] =>
  [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(([, a, b, c]) => a ?? b ?? c ?? '');

const HELP = `git init                    start a repository
git status                  what changed?
git commit -m "message"     save everything
git log                     look back
git branch name             make a branch
git switch name             go to a branch
git clone hello             copy a real repository into this folder
ls, cat file, rm file       look at files, and delete them
echo "text" > file          write a file`;

const commands: Record<string, (words: string[], now: number, disk: Disk) => string> = {
  init: () => {
    me.init();
    return 'A new repository, on the branch main';
  },
  status: () => {
    const { added, changed, deleted } = me.status();
    const lines = [
      ...added.map((path) => `new      ${path}`),
      ...changed.map((path) => `changed  ${path}`),
      ...deleted.map((path) => `deleted  ${path}`),
    ];
    return [`On branch ${me.readHead().branch}`, ...lines].join('\n');
  },
  commit: (words, now) => {
    const message = words[words.indexOf('-m') + 1];
    if (!words.includes('-m') || !message) throw new Error('Write git commit -m "your message"');
    return `[${me.readHead().branch} ${me.commit(message, YOU, now).slice(0, 7)}] ${message}`;
  },
  log: () =>
    me
      .history()
      .map(({ id, message }) => `${id.slice(0, 7)} ${message.split('\n')[0]}`)
      .join('\n') || 'No commits yet',
  branch: ([name], _, disk) => {
    if (name) me.branch(name);
    const { branch } = me.readHead();
    const names = disk.isFolder('.git/refs/heads') ? disk.list('.git/refs/heads') : [];
    return names.map((n) => `${n === branch ? '*' : ' '} ${n}`).join('\n');
  },
  switch: ([name = '']) => {
    me.switchTo(name);
    return `Now on ${name}`;
  },
  clone: ([name], _, disk) => {
    if (name !== 'hello') throw new Error('Only git clone hello works here');
    if (disk.list().length > 0) throw new Error('The folder must be empty. Use "Start again"');
    const files = hello as Record<string, string>;
    me.clone((path) => {
      const content = files[path];
      if (content === undefined) throw new Error(`The other computer has no "${path}"`);
      return Uint8Array.from(atob(content), (letter) => letter.charCodeAt(0));
    });
    return `Cloned hello, with ${me.history().length} commits`;
  },
};

export function shell(line: string, disk: Disk, now: number): string {
  const write = /^echo\s+(.*?)\s*>\s*(\S+)$/.exec(line.trim());
  if (write) {
    disk.write(write[2] as string, `${split(write[1] as string).join(' ')}\n`);
    return '';
  }
  const [program = '', ...words] = split(line);
  if (program === 'git') {
    const command = Object.hasOwn(commands, words[0] ?? '') ? commands[words[0] ?? ''] : undefined;
    if (!command) throw new Error(`Your Git does not know "${words[0] ?? ''}". Type help`);
    return command(words.slice(1), now, disk);
  }
  const [file = ''] = words;
  if (program === 'help') return HELP;
  if (program === 'ls') {
    const names = disk.list(file).filter((name) => file !== '' || name !== '.git');
    return names.map((n) => (disk.isFolder(file ? `${file}/${n}` : n) ? `${n}/` : n)).join('  ');
  }
  if (program === 'cat') return text(disk.read(file)).replace(/\n$/, '');
  if (program === 'rm') {
    disk.remove(file);
    return '';
  }
  throw new Error(`"${program}" is not a command here. Type help`);
}
