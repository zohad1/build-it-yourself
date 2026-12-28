import type { Disk } from '../../bench/src/disk.ts';
import { equal, throws } from '../../bench/src/expect.ts';
import type { Test } from '../../bench/src/runtime.ts';
import { bytes, inflate, join, text } from '../../bench/src/tools.ts';
import { type Entry, me } from './learner.ts';
import { ADA, commitBody, commitText, get, pathTo, put, putCommit, treeOf } from './truth.ts';

/** Names in these tests that look like magic came from the real Git, not from this project. */
const HELLO = 'ce013625030ba8dba906f756967f9e9ca394464a';
const EMPTY = 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391';
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const RAW = new Uint8Array([0, 255, 128, 10, 0, 7]);

const NOON = 1_700_000_000;

function useBranch(disk: Disk, name: string, id?: string) {
  disk.write('.git/HEAD', `ref: refs/heads/${name}\n`);
  if (id) disk.write(`.git/refs/heads/${name}`, `${id}\n`);
}

/** Three commits on main, and the files of the last one on the disk. */
function threeCommits(disk: Disk): [string, string, string] {
  const one = putCommit(disk, { 'a.txt': 'one\n' }, null, 'First', NOON);
  const two = putCommit(disk, { 'a.txt': 'two\n' }, one, 'Second\n\nWith a reason.', NOON + 60);
  const last = { 'a.txt': 'two\n', 'lib/b.txt': 'bee\n' };
  const three = putCommit(disk, last, two, 'Third', NOON + 120);
  useBranch(disk, 'main', three);
  for (const [path, content] of Object.entries(last)) disk.write(path, content);
  return [one, two, three];
}

const test = (name: string, run: (disk: Disk) => void): Test => ({ name, run });

export const TESTS: Record<string, Test[]> = {
  name: [
    test('wraps a text', () =>
      equal(me.wrap('blob', 'hello\n'), bytes('blob 6\0hello\n'), 'The wrapped "hello"')),
    test('names it like the real Git', () =>
      equal(me.nameOf('blob', 'hello\n'), HELLO, 'The name of "hello"')),
    test('names an empty file', () =>
      equal(me.nameOf('blob', ''), EMPTY, 'The name of an empty file')),
    test('counts bytes, not letters', () =>
      equal(me.wrap('blob', 'Zürich'), bytes('blob 7\0Zürich'), 'The "ü" needs two bytes')),
    test('works with bytes that are no text', () =>
      equal(me.wrap('blob', RAW), join('blob 6\0', RAW), 'Six bytes of an image')),
    test('puts the type into the name', () =>
      equal(me.nameOf('tree', ''), EMPTY_TREE, 'The name of an empty tree')),
  ],
  store: [
    test('finds the place for a name', () =>
      equal(me.pathOf(HELLO), pathTo(HELLO), 'The path of "hello"')),
    test('returns the name', () =>
      equal(me.store('blob', 'hello\n'), HELLO, 'What store() returns')),
    test('writes one file, in the right place', (disk) => {
      me.store('blob', 'hello\n');
      equal(disk.exists(pathTo(HELLO)), true, `Is there a file ${pathTo(HELLO)}?`);
    }),
    test('writes it compressed, with its wrapping', (disk) => {
      me.store('blob', 'hello\n');
      const raw = disk.read(pathTo(HELLO));
      equal(raw[0], 0x78, 'The first byte of the compressed file');
      equal(inflate(raw), bytes('blob 6\0hello\n'), 'The file, after inflate()');
    }),
    test('keeps the same thing only once', (disk) => {
      me.store('blob', 'hello\n');
      me.store('blob', 'hello\n');
      equal(disk.list('.git/objects'), ['ce'], 'The folders in .git/objects');
    }),
  ],
  load: [
    test('reads the type', (disk) =>
      equal(me.load(put(disk, 'blob', 'hello\n')).type, 'blob', 'The type')),
    test('reads the content, as bytes', (disk) =>
      equal(me.load(put(disk, 'blob', 'hello\n')).content, bytes('hello\n'), 'The content')),
    test('keeps zero bytes in the content', (disk) =>
      equal(me.load(put(disk, 'blob', RAW)).content, RAW, 'Six bytes of an image')),
    test('reads an empty file', (disk) =>
      equal(me.load(put(disk, 'blob', '')), { type: 'blob', content: bytes('') }, 'Nothing')),
    test('fails when there is no such name', () =>
      throws(() => me.load(EMPTY), 'Loading something that was never stored')),
  ],
  tree: [
    test('stores one file', (disk) => {
      const entries: Entry[] = [{ name: 'a.txt', kind: 'file', id: HELLO }];
      equal(get(disk, me.storeTree(entries)), treeOf(entries), 'The content of the tree');
    }),
    test('stores a folder with its own number', (disk) => {
      const entries: Entry[] = [{ name: 'lib', kind: 'folder', id: EMPTY_TREE }];
      equal(get(disk, me.storeTree(entries)), treeOf(entries), 'The content of the tree');
    }),
    test('sorts by name', (disk) => {
      const [a, b]: [Entry, Entry] = [
        { name: 'a.txt', kind: 'file', id: HELLO },
        { name: 'b.txt', kind: 'file', id: EMPTY },
      ];
      equal(get(disk, me.storeTree([b, a])), treeOf([a, b]), 'The content of the tree');
    }),
    test('does not change the list that it gets', () => {
      const entries: Entry[] = [
        { name: 'b', kind: 'file', id: HELLO },
        { name: 'a', kind: 'file', id: HELLO },
      ];
      me.storeTree(entries);
      equal(entries[0]?.name, 'b', 'The first entry of the list, afterwards');
    }),
    test('sorts folders as if they ended with a slash', () => {
      // git mktree gave this name for the same entries.
      const id = me.storeTree([
        { name: 'lib', kind: 'folder', id: EMPTY_TREE },
        { name: 'lib.txt', kind: 'file', id: HELLO },
        { name: 'lib-old', kind: 'file', id: HELLO },
      ]);
      equal(
        id,
        'ff60c7501e914840a8e1e881ba8db86b6f52c56d',
        'The name of the tree. "lib-old", "lib.txt", "lib/" is the order',
      );
    }),
    test('stores an empty folder', () =>
      equal(me.storeTree([]), EMPTY_TREE, 'The name of an empty tree')),
  ],
  readTree: [
    test('reads one file', (disk) => {
      const entries: Entry[] = [{ name: 'a.txt', kind: 'file', id: HELLO }];
      equal(me.loadTree(put(disk, 'tree', treeOf(entries))), entries, 'The entries');
    }),
    test('tells files from folders', (disk) => {
      const entries: Entry[] = [
        { name: 'a.txt', kind: 'file', id: HELLO },
        { name: 'lib', kind: 'folder', id: EMPTY_TREE },
        { name: 'my notes.md', kind: 'file', id: EMPTY },
      ];
      equal(me.loadTree(put(disk, 'tree', treeOf(entries))), entries, 'The entries');
    }),
    test('is not confused by zeros and spaces in an id', (disk) => {
      const entries: Entry[] = [
        { name: 'a', kind: 'file', id: `00${'20'.repeat(18)}00` },
        { name: 'b', kind: 'file', id: `0a${'00'.repeat(19)}` },
      ];
      equal(me.loadTree(put(disk, 'tree', treeOf(entries))), entries, 'The entries');
    }),
    test('reads an empty tree', (disk) =>
      equal(me.loadTree(put(disk, 'tree', '')), [], 'The entries')),
  ],
  snapshot: [
    test('stores the files of the folder', (disk) => {
      disk.write('a.txt', 'hello\n');
      const id = me.snapshot();
      equal(get(disk, id), treeOf([{ name: 'a.txt', kind: 'file', id: HELLO }]), 'The tree');
      equal(disk.exists(pathTo(HELLO)), true, 'Is the file itself stored too?');
    }),
    test('goes into folders', (disk) => {
      disk.write('src/deep/a.txt', 'hello\n');
      // git write-tree gave this name for the same files.
      equal(me.snapshot(), '1e33f31ae2c91c4f5e38a38a9b834559fb4997b3', 'The name of the snapshot');
    }),
    test('leaves out .git', (disk) => {
      disk.write('.git/HEAD', 'ref: refs/heads/main\n');
      disk.write('a.txt', 'hello\n');
      const names = treeOf([{ name: 'a.txt', kind: 'file', id: HELLO }]);
      equal(get(disk, me.snapshot()), names, 'The tree');
    }),
    test('stores the same folder only once', (disk) => {
      disk.write('one/a.txt', 'hello\n');
      disk.write('two/a.txt', 'hello\n');
      me.snapshot();
      const objects = disk.list('.git/objects').flatMap((f) => disk.list(`.git/objects/${f}`));
      equal(objects.length, 3, 'How many objects: one file, one folder, and the top');
    }),
  ],
  head: [
    test('starts on main', (disk) => {
      me.init();
      equal(text(disk.read('.git/HEAD')), 'ref: refs/heads/main\n', 'The file .git/HEAD');
    }),
    test('knows a branch without commits', (disk) => {
      useBranch(disk, 'main');
      equal(me.readHead(), { branch: 'main', commit: null }, 'What readHead() returns');
    }),
    test('reads the newest commit of the branch', (disk) => {
      useBranch(disk, 'main', HELLO);
      equal(me.readHead(), { branch: 'main', commit: HELLO }, 'What readHead() returns');
    }),
    test('understands names with a slash', (disk) => {
      useBranch(disk, 'fix/typo', HELLO);
      equal(me.readHead().branch, 'fix/typo', 'The branch');
    }),
    test('moves the branch, not HEAD', (disk) => {
      useBranch(disk, 'main', HELLO);
      me.moveHead(EMPTY);
      equal(text(disk.read('.git/refs/heads/main')), `${EMPTY}\n`, 'The file of the branch');
      equal(text(disk.read('.git/HEAD')), 'ref: refs/heads/main\n', 'The file .git/HEAD');
    }),
  ],
  commit: [
    test('writes the first commit', (disk) => {
      useBranch(disk, 'main');
      disk.write('a.txt', 'one\n');
      const id = me.commit('First', ADA, NOON);
      const tree = commitBody(disk, putCommit(disk, { 'a.txt': 'one\n' }, null, 'x')).slice(5, 45);
      equal(commitBody(disk, id), commitText(tree, null, 'First', NOON), 'The commit');
    }),
    test('remembers its parent', (disk) => {
      const three = threeCommits(disk)[2];
      const id = me.commit('Fourth', ADA, NOON);
      equal(commitBody(disk, id).split('\n')[1], `parent ${three}`, 'The second line');
    }),
    test('moves the branch to the new commit', (disk) => {
      threeCommits(disk);
      const id = me.commit('Fourth', ADA, NOON);
      equal(text(disk.read('.git/refs/heads/main')), `${id}\n`, 'The file of the branch');
    }),
    test('gets the same name as in the real Git', (disk) => {
      useBranch(disk, 'main');
      disk.write('a.txt', 'hello\n');
      // git commit gave this name for the same file, author and time.
      equal(
        me.commit('Say hello', ADA, NOON),
        'f4b187cfbd849931ab26e19949aa6cdb922cd1a7',
        'The name of the commit',
      );
    }),
  ],
  history: [
    test('reads a commit', (disk) => {
      const [one, two] = threeCommits(disk);
      const { tree, parent, author, time } = me.readCommit(two);
      equal(parent, one, 'The parent');
      equal(author, ADA, 'The author');
      equal(time, NOON + 60, 'The time, as a number');
      equal(tree, commitBody(disk, two).slice(5, 45), 'The tree');
    }),
    test('reads a message with an empty line', (disk) =>
      equal(
        me.readCommit(threeCommits(disk)[1]).message,
        'Second\n\nWith a reason.',
        'The message, without the last line break',
      )),
    test('has no parent for the first commit', (disk) =>
      equal(me.readCommit(threeCommits(disk)[0]).parent, null, 'The parent')),
    test('walks back, newest first', (disk) => {
      const [one, two, three] = threeCommits(disk);
      equal(
        me.history().map(({ id }) => id),
        [three, two, one],
        'The ids',
      );
    }),
    test('is empty before the first commit', (disk) => {
      useBranch(disk, 'main');
      equal(me.history(), [], 'The history');
    }),
  ],
  status: [
    test('lists all files of a tree', (disk) => {
      const tree = commitBody(disk, threeCommits(disk)[2]).slice(5, 45);
      const [a, b] = [put(disk, 'blob', 'two\n'), put(disk, 'blob', 'bee\n')];
      equal(me.filesOf(tree), { 'a.txt': a, 'lib/b.txt': b }, 'Paths and ids');
    }),
    test('says nothing when nothing changed', (disk) => {
      threeCommits(disk);
      equal(me.status(), { added: [], changed: [], deleted: [] }, 'The status');
    }),
    test('finds new, changed and deleted files', (disk) => {
      threeCommits(disk);
      disk.write('new.txt', 'new\n');
      disk.write('a.txt', 'three\n');
      disk.remove('lib/b.txt');
      const all = { added: ['new.txt'], changed: ['a.txt'], deleted: ['lib/b.txt'] };
      equal(me.status(), all, 'The status');
    }),
    test('everything is new before the first commit', (disk) => {
      useBranch(disk, 'main');
      disk.write('b.txt', '');
      disk.write('a.txt', '');
      equal(me.status().added, ['a.txt', 'b.txt'], 'The added files');
    }),
  ],
  switch: [
    test('makes a branch at the same commit', (disk) => {
      const three = threeCommits(disk)[2];
      me.branch('try');
      equal(text(disk.read('.git/refs/heads/try')), `${three}\n`, 'The file of the branch');
      equal(text(disk.read('.git/HEAD')), 'ref: refs/heads/main\n', 'HEAD stays where it is');
    }),
    test('brings back the files of a branch', (disk) => {
      const [one] = threeCommits(disk);
      disk.write('.git/refs/heads/old', `${one}\n`);
      me.switchTo('old');
      equal(text(disk.read('a.txt')), 'one\n', 'The file a.txt');
      equal(text(disk.read('.git/HEAD')), 'ref: refs/heads/old\n', 'The file .git/HEAD');
    }),
    test('removes files that the branch does not have', (disk) => {
      const [one] = threeCommits(disk);
      disk.write('.git/refs/heads/old', `${one}\n`);
      me.switchTo('old');
      equal(disk.exists('lib/b.txt'), false, 'Is lib/b.txt still there?');
    }),
    test('never throws away work', (disk) => {
      const [one] = threeCommits(disk);
      disk.write('.git/refs/heads/old', `${one}\n`);
      disk.write('a.txt', 'three hours of work\n');
      throws(() => me.switchTo('old'), 'Switching with changes that are not committed');
      equal(text(disk.read('a.txt')), 'three hours of work\n', 'The file a.txt');
    }),
    test('fails for a branch that does not exist', (disk) => {
      threeCommits(disk);
      throws(() => me.switchTo('nope'), 'Switching to a branch that does not exist');
    }),
  ],
  clone: [
    test('fetches every object', (disk) => {
      const { remote, objects } = elsewhere(disk);
      me.clone(remote);
      const found = objects.filter((path) => disk.exists(`.git/${path}`));
      equal(found, objects, 'The objects that arrived');
    }),
    test('ends up on the branch of the other side', (disk) => {
      const { remote, newest } = elsewhere(disk);
      me.clone(remote);
      equal(text(disk.read('.git/HEAD')), 'ref: refs/heads/trunk\n', 'The file .git/HEAD');
      equal(text(disk.read('.git/refs/heads/trunk')), `${newest}\n`, 'The file of the branch');
    }),
    test('puts the files on the disk', (disk) => {
      me.clone(elsewhere(disk).remote);
      equal(text(disk.read('lib/b.txt')), 'bee\n', 'The file lib/b.txt');
    }),
    test('asks for every file only once', (disk) => {
      const { remote, asked } = elsewhere(disk);
      me.clone(remote);
      const twice = asked.filter(
        (path, i) => path.startsWith('objects') && asked.indexOf(path) < i,
      );
      equal(twice, [], 'Files that were asked for again');
    }),
  ],
};

/** A repository on another computer, with the disk empty again. */
function elsewhere(disk: Disk) {
  const [one, , three] = threeCommits(disk);
  const files = new Map<string, Uint8Array>();
  const paths = disk
    .list('.git/objects')
    .flatMap((folder) => disk.list(`.git/objects/${folder}`).map((n) => `objects/${folder}/${n}`));
  for (const path of paths) files.set(path, disk.read(`.git/${path}`));
  files.set('HEAD', bytes('ref: refs/heads/trunk\n'));
  files.set('info/refs', bytes(`${one}\trefs/heads/old\n${three}\trefs/heads/trunk\n`));
  for (const path of paths) disk.remove(`.git/${path}`);
  for (const path of ['.git/HEAD', '.git/refs/heads/main', 'a.txt', 'lib/b.txt']) disk.remove(path);
  const asked: string[] = [];
  const remote = (path: string) => {
    asked.push(path);
    const content = files.get(path);
    if (!content) throw new Error(`The other computer has no "${path}"`);
    return content;
  };
  return { remote, objects: paths, newest: three, asked };
}
