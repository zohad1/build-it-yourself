import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { STEPS } from '@build-it/git';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';

let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
});

const row = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Tests' }).getByRole('button', { name });
const run = (page: Page) => page.getByRole('button', { name: 'Run the tests' }).click();

async function write(page: Page, code: string) {
  await page.getByRole('textbox', { name: /^Your code/ }).click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
}

/** A visitor who has already built some parts. */
async function withParts(page: Page, count: number) {
  const kept = Object.fromEntries(STEPS.slice(0, count).map((s) => [s.id, s.solution]));
  const state = JSON.stringify({ state: { drafts: kept, kept, hints: {} }, version: 0 });
  await page.addInitScript((state) => {
    // This also runs in the sandbox, which has no storage.
    if (window === top && !localStorage.getItem('build-it-git'))
      localStorage.setItem('build-it-git', state);
  }, state);
}

test('builds the first part, and remembers it', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Cut off the first part' }).click();
  await run(page);
  await expect(row(page, 'wraps a text')).toContainText('failed');
  await expect(page.getByText('Your code gave')).toBeVisible();

  await write(page, STEPS[0]?.solution ?? '');
  if (isMobile) await run(page);
  else await page.keyboard.press('ControlOrMeta+Enter');
  await expect(page.getByText('Wheels on.')).toBeVisible();
  await page.getByRole('link', { name: 'Next: Put them in a store' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Put them in a store');

  await page.reload();
  await page.getByRole('link', { name: 'All parts' }).click();
  await expect(page.getByRole('link', { name: 'Go on with part 2' })).toBeVisible();
  await expect(page.getByRole('img', { name: '1 of 12 parts are built' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('shows the line of a mistake', async ({ page }) => {
  await page.goto('/#name');
  await write(page, 'function wrap() {\n  return nope;\n}\nfunction nameOf() {}');
  await run(page);
  await expect(page.getByText('ReferenceError: nope is not defined (line 2)')).toBeVisible();
  await expect(page.locator('.cm-bad')).toContainText('return nope');
});

test('explains code that cannot be read', async ({ page }) => {
  await page.goto('/#name');
  await write(page, 'function wrap() {}\nfunction nameOf( {\n}');
  await run(page);
  await expect(page.getByText(/SyntaxError: .*\(line [23]\)/)).toBeVisible();
});

test('stops a loop that never ends', async ({ page }) => {
  await page.goto('/#name');
  await write(page, 'function wrap() { while (true); }\nfunction nameOf() {}');
  await run(page);
  await expect(page.getByText('Is there a loop that never ends?')).toBeVisible();
  await expect(row(page, 'wraps a text')).toContainText('failed');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('keeps the code in its box', async ({ page }) => {
  // A real server that would notice every visit.
  const visits: string[] = [];
  const server = createServer((request, response) => {
    visits.push(request.url ?? '');
    response.writeHead(200, { 'access-control-allow-origin': '*' }).end('hello');
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo;
  const home = `http://127.0.0.1:${port}`;
  await page.goto('/#name');
  await page.evaluate((home) => fetch(home, { mode: 'no-cors' }).catch(() => {}), home);

  await write(
    page,
    `function wrap() { return [typeof document, typeof localStorage, typeof parent].join(); }
function nameOf() {
  const no = (action) => { try { action(); return 'open'; } catch { return 'closed'; } };
  fetch('${home}/fetch').catch(() => {});
  try { new WebSocket('ws://127.0.0.1:${port}/socket'); } catch {}
  try { new EventSource('${home}/events'); } catch {}
  import('${home}/import.js').catch(() => {});
  // Give them time to leave, before the sandbox is removed.
  const until = Date.now() + 300;
  while (Date.now() < until);
  const web = new XMLHttpRequest();
  return [
    no(() => { web.open('GET', '${home}/xhr', false); web.send(); }),
    no(() => importScripts('${home}/script.js')),
  ].join();
}`,
  );
  await run(page);
  await expect(page.getByText('undefined,undefined,undefined', { exact: true })).toBeVisible();
  await row(page, 'names it like the real Git').click();
  await expect(page.getByText('closed,closed', { exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  server.close();
  expect(visits).toEqual([]);
});

test('gives hints one by one, and the answer last', async ({ page }) => {
  await page.goto('/#store');
  await page.getByRole('button', { name: 'Give me a hint' }).click();
  await expect(page.getByText('are the first two letters')).toBeVisible();
  await page.getByRole('button', { name: 'Another hint' }).click();
  await page.getByRole('button', { name: 'One more hint' }).click();
  await page.getByRole('button', { name: 'Show me the answer' }).click();
  await expect(
    page.getByText('disk.write(pathOf(id), deflate(wrap(type, content)));'),
  ).toBeVisible();
});

test('shows what is on the disk', async ({ page }) => {
  await withParts(page, 2);
  await page.goto('/#store');
  await run(page);
  await row(page, 'returns the name').click();
  await expect(page.getByRole('region', { name: 'The disk after this test' })).toContainText(
    'blob 6\\0hello\\n',
  );
});

test('all twelve parts turn green in a browser', async ({ page }) => {
  await withParts(page, STEPS.length);
  for (const { id, part } of STEPS) {
    await page.goto(`/#${id}`);
    await run(page);
    await expect(page.getByText(`${part} on.`)).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('makes a repository that the real Git accepts', async ({ page }) => {
  await withParts(page, STEPS.length);
  await page.goto('/#run');
  await expect(page.getByText('only code that you wrote')).toBeVisible();
  for (const command of ['git init', 'echo hi > a.txt', 'git commit -m "Say hi"', 'git log']) {
    await page.getByLabel('Command', { exact: true }).fill(command);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('log')).toContainText(`$ ${command}`);
  }
  await expect(page.getByRole('list', { name: 'Your last commits' })).toContainText('Say hi');

  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download for the real Git' }).click();
  const zip = unzipSync(new Uint8Array(readFileSync(await (await waiting).path())));
  const home = mkdtempSync(join(tmpdir(), 'download-'));
  for (const [path, content] of Object.entries(zip)) {
    mkdirSync(dirname(join(home, path)), { recursive: true });
    writeFileSync(join(home, path), content);
  }
  const git = (...words: string[]) =>
    execFileSync('git', words, { cwd: join(home, 'my-repository'), encoding: 'utf8' }).trim();
  expect(git('fsck', '--strict')).toBe('');
  expect(git('log', '--format=%s by %an')).toBe('Say hi by You');
  rmSync(home, { recursive: true, force: true, maxRetries: 5 });
});

test('clones a real repository', async ({ page }) => {
  await page.goto('/#run');
  await page.getByLabel('Command', { exact: true }).fill('git clone hello');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('Cloned hello, with 4 commits');
  await expect(page.getByRole('list', { name: 'Your last commits' })).toContainText(
    'Say thank you',
  );
});

test('has no accessibility problems', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await withParts(page, 3);
  const check = async () => {
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over).toBeLessThanOrEqual(0);
  };
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await check();
  await page.goto('/#tree');
  await page.getByRole('button', { name: 'Give me a hint' }).click();
  await run(page);
  await expect(row(page, 'stores an empty folder')).toContainText(/passed|failed/);
  await check();
  await page.goto('/#run');
  await page.getByRole('button', { name: /^Try/ }).click();
  await expect(page.getByRole('log')).toContainText('A new repository');
  await check();
});
