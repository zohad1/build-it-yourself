/**
 * node packages/git/make-hello.ts   makes the repository that people clone, with the real Git.
 * It is served as plain files at /hello.git, so the real Git can clone it too.
 */
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WHO = 'Build It Yourself';
const MAIL = 'hello@example.com';
const HISTORY: [message: string, files: Record<string, string>][] = [
  ['Lay the first rail', { 'README.md': '# Hello\n\nYour own Git fetched this file.\n' }],
  [
    'Open two stations',
    { 'stations/first.txt': 'Hash Hill\n', 'stations/second.txt': 'Tree Junction\n' },
  ],
  [
    'Write the timetable',
    { 'timetable.txt': '09:00 Hash Hill\n09:12 Tree Junction\n09:40 Commit Central\n' },
  ],
  [
    'Say thank you',
    {
      'README.md':
        '# Hello\n\nYour own Git fetched this file, and four commits, from a real repository.\n\nEvery byte went through code that you wrote.\n',
    },
  ],
];

const folder = mkdtempSync(join(tmpdir(), 'hello-'));
const git = (seconds: number, ...words: string[]) => {
  const date = `${seconds} +0000`;
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: WHO,
    GIT_AUTHOR_EMAIL: MAIL,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: WHO,
    GIT_COMMITTER_EMAIL: MAIL,
    GIT_COMMITTER_DATE: date,
  };
  execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...words], {
    cwd: folder,
    env,
  });
};

git(0, 'init', '-q', '-b', 'main', '--template=');
for (const [i, [message, files]] of HISTORY.entries()) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(folder, path, '..'), { recursive: true });
    writeFileSync(join(folder, path), content);
  }
  git(0, 'add', '.');
  git(1_767_225_600 + i * 86_400, 'commit', '-q', '-m', message);
}
git(0, 'update-server-info');

const target = fileURLToPath(new URL('../../apps/web/public/hello.git/', import.meta.url));
rmSync(target, { recursive: true, force: true });
const wanted = /^(HEAD|info\/refs|objects\/(info\/packs|[0-9a-f]{2}\/[0-9a-f]{38}))$/;
const packed: Record<string, string> = {};
const source = join(folder, '.git');
for (const entry of (readdirSync(source, { recursive: true }) as string[]).sort()) {
  const path = relative('.', entry).split(sep).join('/');
  if (!statSync(join(source, entry)).isFile() || !wanted.test(path)) continue;
  cpSync(join(source, entry), join(target, path), { recursive: true });
  packed[path] = readFileSync(join(source, entry)).toString('base64');
}
writeFileSync(new URL('./src/hello.json', import.meta.url), `${JSON.stringify(packed, null, 2)}\n`);
rmSync(folder, { recursive: true, force: true });
console.log(`${Object.keys(packed).length} files`);
