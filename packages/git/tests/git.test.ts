import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { assemble, type Files, type Message, type Part } from '@build-it/bench';
import { runInNode } from '@build-it/bench/node';
import { afterAll, describe, expect, test } from 'vitest';
import { buildRuntime } from '../src/build.ts';
import { STEPS } from '../src/index.ts';

const runtime = await buildRuntime();
const SOLVED: Part[] = STEPS.map(({ names, solution }) => ({ names, code: solution }));

/** Runs the tests of a step with other code, and the solutions before it. */
async function check(id: string, code: string, patience?: number) {
  const step = STEPS.findIndex((step) => step.id === id);
  const names = (STEPS[step] as (typeof STEPS)[number]).names;
  const { source, lines } = assemble(runtime, [...SOLVED.slice(0, step), { names, code }], step);
  return runInNode(source, { kind: 'test', step, lines }, patience);
}

const failures = (messages: Message[]) =>
  messages.flatMap((message) =>
    message.kind === 'result' && message.problem ? [message.problem] : [],
  );
const solutionOf = (id: string) => STEPS.find((step) => step.id === id)?.solution ?? '';

async function type(lines: string[], files: Files = new Map(), now = 1_700_000_000) {
  const { source, lines: own } = assemble(runtime, SOLVED, 0);
  let disk = files;
  const outputs: string[] = [];
  for (const [i, line] of lines.entries()) {
    const order = { kind: 'shell', line, files: disk, now: now + i, lines: own } as const;
    const answer = (await runInNode(source, order)).find((m) => m.kind === 'shell');
    if (!answer) throw new Error(`"${line}" gave no answer`);
    outputs.push(answer.problem ? `! ${answer.problem.message}` : answer.output);
    disk = answer.files;
  }
  return { outputs, files: disk };
}

describe.each(STEPS)('$id', ({ id, starter, solution }) => {
  test('the solution turns every test green', async () => {
    const messages = await check(id, solution);
    expect(failures(messages)).toEqual([]);
    expect(messages.filter(({ kind }) => kind === 'result').length).toBeGreaterThan(3);
    expect(messages.at(-1)).toEqual({ kind: 'end' });
  });

  test('the starter runs, but is not enough', async () => {
    const messages = await check(id, starter);
    expect(messages.at(-1)).toEqual({ kind: 'end' });
    expect(failures(messages).length).toBeGreaterThan(0);
  });
});

describe('typical mistakes are found', () => {
  test.each([
    ['name', 'String(body.length)', 'String(content.length)', 'The "ü" needs two bytes'],
    ['store', 'deflate(wrap(type, content))', 'deflate(content)', 'after inflate()'],
    ['load', 'raw.indexOf(0) + 1', 'raw.lastIndexOf(0) + 1', 'Six bytes'],
    ['tree', "entry.name + '/'", 'entry.name', 'is the order'],
    ['tree', '[...entries]', 'entries', 'The first entry of the list'],
    ['readTree', 'content.indexOf(32, at)', 'content.lastIndexOf(32)', 'The entries'],
    ['snapshot', "if (name === '.git') continue;", '', 'The tree'],
    ['head', "slice('ref: refs/heads/'.length)", "split('/').pop()", 'The branch'],
    ['commit', "message + '\\n'", 'message', 'The commit'],
    ['history', 'Number(time)', 'time', 'as a number'],
    ['switch', "throw new Error('Commit your changes first');", '', 'not committed'],
    ['clone', 'if (disk.exists(pathOf(id))) return;', '', 'asked for again'],
  ])('%s: %s', async (id, good, bad, message) => {
    const code = solutionOf(id);
    expect(code).toContain(good);
    const found = failures(await check(id, code.replace(good, bad)));
    expect(found.map((problem) => problem.message).join()).toContain(message);
  });
});

describe('problems are explained', () => {
  test('with the line in the own code', async () => {
    const [problem] = failures(
      await check(
        'name',
        'function wrap() {\n  return 1;\n}\n\nfunction nameOf() {\n  return nope;\n}',
      ).then((m) => m.slice(2)),
    );
    expect(problem).toMatchObject({ message: 'ReferenceError: nope is not defined', line: 6 });
  });

  test('with both values', async () => {
    const [problem] = failures(
      await check('name', 'const wrap = (t, c) => join(t, c); const nameOf = wrap;'),
    );
    expect(problem).toEqual({
      message: 'The wrapped "hello"',
      got: 'blobhello\\n\n',
      expected: 'blob 6\\0hello\\n\n',
    });
  });

  test('when a function is missing', async () => {
    const [problem] = failures(await check('name', 'function wrap() {}'));
    expect(problem?.message).toBe('There is no function called nameOf()');
  });

  test('when a test never ends', async () => {
    const code = "function wrap() { while (true); }\nfunction nameOf() { return ''; }";
    const messages = await check('name', code, 700);
    expect(messages).toEqual([{ kind: 'start', index: 0, name: 'wraps a text' }]);
  });
});

describe('the shell', () => {
  test('tells a small story', async () => {
    const { outputs } = await type([
      'git init',
      'echo "one" > a.txt',
      'git status',
      'git commit -m "First commit"',
      'git branch try',
      'git switch try',
      'echo two > a.txt',
      'git switch main',
      'git commit -m Second',
      'git switch main',
      'cat a.txt',
      'git log',
      'git push',
    ]);
    expect(outputs[2]).toBe('On branch main\nnew      a.txt');
    expect(outputs[3]).toMatch(/^\[main [0-9a-f]{7}\] First commit$/);
    expect(outputs[4]).toBe('* main\n  try');
    expect(outputs[7]).toBe('! Commit your changes first');
    expect(outputs[10]).toBe('one');
    expect(outputs[11]).toMatch(/^[0-9a-f]{7} First commit$/);
    expect(outputs[12]).toBe('! Your Git does not know "push". Type help');
  });
});

describe('the real Git', () => {
  const home = mkdtempSync(join(tmpdir(), 'build-it-'));
  afterAll(() => rmSync(home, { recursive: true, force: true, maxRetries: 5 }));
  const git = async (folder: string, ...words: string[]) =>
    (await promisify(execFile)('git', words, { cwd: folder })).stdout.trim();
  const save = (name: string, files: Files) => {
    for (const [path, content] of files) {
      mkdirSync(dirname(join(home, name, path)), { recursive: true });
      writeFileSync(join(home, name, path), content);
    }
    return join(home, name);
  };

  test('reads what the learner made', async () => {
    const { files } = await type([
      'git init',
      'echo one > a.txt',
      'echo deep > lib/b.txt',
      'echo between > lib-old',
      'git commit -m First',
      'git branch try',
      'git switch try',
      'rm lib-old',
      'git commit -m "Remove the old one"',
    ]);
    const folder = save('mine', files);
    expect(await git(folder, 'fsck', '--strict', '--no-dangling')).toBe('');
    expect(await git(folder, 'log', '--format=%s|%an|%at')).toBe(
      'Remove the old one|You|1700000008\nFirst|You|1700000004',
    );
    expect(await git(folder, 'branch', '--show-current')).toBe('try');
    await git(folder, '-c', 'core.autocrlf=false', 'reset', '-q');
    expect(await git(folder, '-c', 'core.autocrlf=false', 'status', '--porcelain')).toBe('');
  });

  test('clones the same repository from the same files', async () => {
    const root = fileURLToPath(new URL('../../../apps/web/public', import.meta.url));
    const server = createServer((request, response) => {
      try {
        response.end(readFileSync(join(root, (request.url ?? '').split('?')[0] ?? '')));
      } catch {
        response.writeHead(404).end();
      }
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    await git(
      home,
      '-c',
      'core.autocrlf=false',
      'clone',
      '-q',
      `http://127.0.0.1:${port}/hello.git`,
      'theirs',
    );
    server.close();

    const { outputs, files } = await type(['git clone hello', 'git log', 'git status']);
    const folder = save('ours', files);
    expect(outputs[0]).toBe('Cloned hello, with 4 commits');
    expect(outputs[2]).toBe('On branch main');
    expect(await git(folder, 'rev-parse', 'HEAD')).toBe(
      await git(join(home, 'theirs'), 'rev-parse', 'HEAD'),
    );
    expect(await git(folder, 'fsck', '--strict')).toBe('');
    const plain = (name: string) =>
      (readdirSync(join(home, name), { recursive: true }) as string[])
        .filter((path) => !path.startsWith('.git'))
        .sort();
    expect(plain('ours')).toEqual(plain('theirs'));
  });
});
