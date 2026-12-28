/** The lessons. `code` between backticks is shown as code. */

export interface Step {
  id: string;
  title: string;
  /** The part of the engine that this step gives you. */
  part: string;
  names: string[];
  text: string[];
  /** The same thing in the real Git. */
  real: { command: string; output: string };
  hints: string[];
  starter: string;
  solution: string;
}

export const STEPS: Step[] = [
  {
    id: 'name',
    title: 'Give things a name',
    part: 'Wheels',
    names: ['wrap', 'nameOf'],
    text: [
      'Git never asks what a file is called. It asks what is **in** it. From the content it computes a name of 40 letters and digits. The same content always gets the same name, on every computer in the world.',
      'First, wrap the content: the type, a space, the length in bytes, a zero byte, and then the content itself. A file has the type `blob`, so "hello" with a line break becomes `blob 6\\0hello\\n`.',
      'The name is the SHA-1 of these wrapped bytes. That is all.',
    ],
    real: {
      command: "printf 'hello\\n' | git hash-object --stdin",
      output: 'ce013625030ba8dba906f756967f9e9ca394464a',
    },
    hints: [
      '`join()` takes as many texts and bytes as you like, and gives you one row of bytes.',
      'Turn the content into bytes first: `const body = join(content)`. Then `body.length` counts bytes, also for letters like "ü".',
      "The zero byte is written `'\\0'` in JavaScript. The whole thing: `join(type, ' ', String(body.length), '\\0', body)`.",
    ],
    starter: `/** type, space, length in bytes, a zero byte, content */
function wrap(type, content) {
  return join(content);
}

/** The SHA-1 of the wrapped bytes */
function nameOf(type, content) {
  return 'no name yet';
}`,
    solution: `/** type, space, length in bytes, a zero byte, content */
function wrap(type, content) {
  const body = join(content);
  return join(type, ' ', String(body.length), '\\0', body);
}

/** The SHA-1 of the wrapped bytes */
function nameOf(type, content) {
  return sha1(wrap(type, content));
}`,
  },
  {
    id: 'store',
    title: 'Put them in a store',
    part: 'Frame',
    names: ['pathOf', 'store'],
    text: [
      'Now that everything has a name, you can put it away. Git keeps each thing in one file under `.git/objects`. The first two letters of the name are the folder, the other 38 are the file.',
      'The file contains the wrapped bytes, compressed with `deflate()`.',
      'Because the name comes from the content, the same thing is stored only once, no matter how often you save it. You get this for free.',
    ],
    real: {
      command: "printf 'hello\\n' | git hash-object -w --stdin && ls .git/objects/ce",
      output: '013625030ba8dba906f756967f9e9ca394464a',
    },
    hints: [
      '`id.slice(0, 2)` are the first two letters, `id.slice(2)` is the rest.',
      '`disk.write(path, bytes)` makes the folders by itself.',
      'Use what you built: `disk.write(pathOf(id), deflate(wrap(type, content)))`, and return the name.',
    ],
    starter: `/** ce0136… lives in .git/objects/ce/0136… */
function pathOf(id) {
  return '.git/objects/';
}

/** Saves something, and returns its name */
function store(type, content) {
  const id = nameOf(type, content);

  return id;
}`,
    solution: `/** ce0136… lives in .git/objects/ce/0136… */
function pathOf(id) {
  return '.git/objects/' + id.slice(0, 2) + '/' + id.slice(2);
}

/** Saves something, and returns its name */
function store(type, content) {
  const id = nameOf(type, content);
  disk.write(pathOf(id), deflate(wrap(type, content)));
  return id;
}`,
  },
  {
    id: 'load',
    title: 'Get them back',
    part: 'Rods',
    names: ['load'],
    text: [
      'A store is only useful if you can take things out again. Read the file, `inflate()` it, and you have the wrapped bytes: `blob 6\\0hello\\n`.',
      'The type ends at the first space. The content begins after the first zero byte. Be careful: the content can have more zero bytes, for example in an image.',
      'Return the type as text, and the content as bytes. You do not know if it is a text.',
    ],
    real: { command: 'git cat-file -p ce0136', output: 'hello' },
    hints: [
      'Rows of bytes have `indexOf()`. The zero byte is `raw.indexOf(0)`, and a space is the number 32.',
      '`raw.slice(from, to)` cuts out a piece, and `text()` turns it into a text.',
      'The content is `raw.slice(raw.indexOf(0) + 1)`. The type is `text(raw.slice(0, raw.indexOf(32)))`.',
    ],
    starter: `/** Finds something by its name */
function load(id) {
  const raw = inflate(disk.read(pathOf(id)));

  return { type: '', content: raw };
}`,
    solution: `/** Finds something by its name */
function load(id) {
  const raw = inflate(disk.read(pathOf(id)));
  const type = text(raw.slice(0, raw.indexOf(32)));
  const content = raw.slice(raw.indexOf(0) + 1);
  return { type, content };
}`,
  },
  {
    id: 'tree',
    title: 'Describe a folder',
    part: 'Boiler',
    names: ['storeTree'],
    text: [
      'So far, nobody knows what the files are called. That is written in a **tree**: a list of names and ids, which is stored like everything else, with the type `tree`.',
      'Each entry is a number, a space, the name, a zero byte, and the id. The number is `100644` for a file and `40000` for a folder. The id is not written as 40 letters here, but as 20 bytes: `hexToBytes(id)`. There is nothing between the entries.',
      'The order matters, or the same folder would get two names. Sort by name. There is one trap that most people fall into: a folder is sorted as if its name ended with a slash.',
    ],
    real: {
      command: 'git cat-file -p main^{tree}',
      output:
        '100644 blob 98df1508ebdc1304ef55dd8481e5afe6fafbb549\tREADME.md\n040000 tree d61ae43708d8f79c71852ec63012ae6b08fdbe00\tstations\n100644 blob ef77067456f766720101241d2e964bdc5a5b5b66\ttimetable.txt',
    },
    hints: [
      'Sort a copy, so that the list of the caller stays as it is: `[...entries].sort(…)`.',
      'Compare with `<`: `(a, b) => (key(a) < key(b) ? -1 : 1)`. And `key` adds a slash to the name of a folder.',
      "Collect the pieces: `sorted.flatMap((e) => [number, ' ', e.name, '\\0', hexToBytes(e.id)])`. Then `store('tree', join(...pieces))`.",
    ],
    starter: `/**
 * Each entry looks like { name: 'a.txt', kind: 'file', id: 'ce0136…' }.
 * The kind is 'file' or 'folder'. Returns the name of the tree.
 */
function storeTree(entries) {
  const pieces = [];

  return store('tree', join(...pieces));
}`,
    solution: `/**
 * Each entry looks like { name: 'a.txt', kind: 'file', id: 'ce0136…' }.
 * The kind is 'file' or 'folder'. Returns the name of the tree.
 */
function storeTree(entries) {
  const key = (entry) => (entry.kind === 'folder' ? entry.name + '/' : entry.name);
  const sorted = [...entries].sort((a, b) => (key(a) < key(b) ? -1 : 1));
  const pieces = sorted.flatMap((entry) => [
    entry.kind === 'folder' ? '40000' : '100644',
    ' ',
    entry.name,
    '\\0',
    hexToBytes(entry.id),
  ]);
  return store('tree', join(...pieces));
}`,
  },
  {
    id: 'readTree',
    title: 'Read a folder',
    part: 'Firebox',
    names: ['loadTree'],
    text: [
      'Now the way back: from the bytes of a tree to a list of entries.',
      'You cannot simply split at the zero bytes, because the 20 bytes of an id can be anything, also zero or a space. So walk through the row: find the space, find the zero byte, take 20 bytes, and go on from there.',
    ],
    real: {
      command: 'git ls-tree main stations/',
      output:
        '100644 blob c107b31b5f9767d611059021b15cc8b1356ecb0a\tstations/first.txt\n100644 blob 6ea7306795e84d555368fa41b6c7e7d0baa2a46d\tstations/second.txt',
    },
    hints: [
      'Keep a position: `let at = 0`, and repeat `while (at < content.length)`.',
      '`content.indexOf(32, at)` finds the next space from there. The same works for the zero byte.',
      'After the zero byte at `zero`, the id is `bytesToHex(content.slice(zero + 1, zero + 21))`, and the next entry starts at `zero + 21`.',
    ],
    starter: `/** Returns entries like { name: 'a.txt', kind: 'file', id: 'ce0136…' } */
function loadTree(id) {
  const { content } = load(id);
  const entries = [];

  return entries;
}`,
    solution: `/** Returns entries like { name: 'a.txt', kind: 'file', id: 'ce0136…' } */
function loadTree(id) {
  const { content } = load(id);
  const entries = [];
  let at = 0;
  while (at < content.length) {
    const space = content.indexOf(32, at);
    const zero = content.indexOf(0, space);
    const kind = text(content.slice(at, space)) === '40000' ? 'folder' : 'file';
    const name = text(content.slice(space + 1, zero));
    entries.push({ name, kind, id: bytesToHex(content.slice(zero + 1, zero + 21)) });
    at = zero + 21;
  }
  return entries;
}`,
  },
  {
    id: 'snapshot',
    title: 'Take a snapshot',
    part: 'Cab',
    names: ['snapshot'],
    text: [
      'This is the heart of Git. Go through a folder, store every file as a `blob`, and store the list as a tree. If there is a folder inside, take a snapshot of it first, and use its id.',
      'At the end, one single name stands for everything: every file, every folder, every letter. If anything changes, this name changes too. If a folder stays the same, it keeps its name, and is not stored again.',
      'Leave out `.git`. The store should not store itself.',
    ],
    real: {
      command: 'echo hello > src/deep/a.txt && git add . && git write-tree',
      output: '1e33f31ae2c91c4f5e38a38a9b834559fb4997b3',
    },
    hints: [
      "`disk.list(folder)` gives you the names in a folder. The top is `''`.",
      "Build the path with care: at the top it is just `name`, inside it is `folder + '/' + name`.",
      "For a folder, the function calls itself: `{ name, kind: 'folder', id: snapshot(path) }`.",
    ],
    starter: `/** Stores a folder with everything in it, and returns the name of its tree */
function snapshot(folder = '') {
  const entries = [];
  for (const name of disk.list(folder)) {
    // disk.isFolder(path) and disk.read(path) will help
  }
  return storeTree(entries);
}`,
    solution: `/** Stores a folder with everything in it, and returns the name of its tree */
function snapshot(folder = '') {
  const entries = [];
  for (const name of disk.list(folder)) {
    if (name === '.git') continue;
    const path = folder === '' ? name : folder + '/' + name;
    if (disk.isFolder(path)) {
      entries.push({ name, kind: 'folder', id: snapshot(path) });
    } else {
      entries.push({ name, kind: 'file', id: store('blob', disk.read(path)) });
    }
  }
  return storeTree(entries);
}`,
  },
  {
    id: 'head',
    title: 'Know where you are',
    part: 'Headlamp',
    names: ['init', 'readHead', 'moveHead'],
    text: [
      'Names of 40 letters are hard to remember. So Git has branches, and a branch is a surprisingly small thing: a file with one name in it. The branch `main` is the file `.git/refs/heads/main`.',
      'Which branch are you on? This is written in `.git/HEAD`, for example `ref: refs/heads/main`. Both files end with a line break.',
      'In a new repository, `HEAD` already points to `main`, but the file of `main` does not exist yet. There is no commit that it could name.',
    ],
    real: { command: 'cat .git/HEAD', output: 'ref: refs/heads/main' },
    hints: [
      "`init()` only writes one file: `disk.write('.git/HEAD', 'ref: refs/heads/main\\n')`.",
      "Read it with `text(disk.read('.git/HEAD')).trim()`, and cut off `ref: refs/heads/`. A branch can have slashes in its name, so do not split at them.",
      '`disk.exists(path)` tells you if the branch has a commit. If not, the commit is `null`.',
    ],
    starter: `/** Makes a new repository, on the branch main */
function init() {

}

/** Returns { branch: 'main', commit: 'ce0136…' }, or null as commit */
function readHead() {
  return { branch: '', commit: null };
}

/** Lets the branch that you are on point to another commit */
function moveHead(id) {

}`,
    solution: `/** Makes a new repository, on the branch main */
function init() {
  disk.write('.git/HEAD', 'ref: refs/heads/main\\n');
}

/** Returns { branch: 'main', commit: 'ce0136…' }, or null as commit */
function readHead() {
  const branch = text(disk.read('.git/HEAD')).trim().slice('ref: refs/heads/'.length);
  const path = '.git/refs/heads/' + branch;
  const commit = disk.exists(path) ? text(disk.read(path)).trim() : null;
  return { branch, commit };
}

/** Lets the branch that you are on point to another commit */
function moveHead(id) {
  disk.write('.git/refs/heads/' + readHead().branch, id + '\\n');
}`,
  },
  {
    id: 'commit',
    title: 'Make a commit',
    part: 'Chimney',
    names: ['commit'],
    text: [
      'A commit is a snapshot with a story: what, who, when, why, and what came before. It is stored as a text with the type `commit`:',
      '`tree 1e33f3…`\n`parent f4b187…`\n`author Ada <ada@example.com> 1700000000 +0000`\n`committer Ada <ada@example.com> 1700000000 +0000`\n\n`Say hello`',
      'The time is in seconds since 1970, and `+0000` is the time zone. The committer is the same person here. The first commit has no line with `parent`. An empty line comes before the message, and a line break at the very end.',
      'After that, move the branch to the new commit. And yes, a commit has a name too, made from all of this. So nobody can change the past without changing every name after it.',
    ],
    real: {
      command: "git commit -m 'Say hello' && git cat-file -p HEAD",
      output: 'tree 2e81171448eb9f2ee3821e3d447aa6b2fe3ddba1\nauthor Ada <ada@example.com> …',
    },
    hints: [
      "Two lines need the same ending: `const who = author + ' ' + time + ' +0000'`.",
      'The parent is `readHead().commit`. If it is `null`, leave out the whole line, also its line break.',
      "Build the text line by line, `store('commit', body)`, then `moveHead(id)`, and return the id.",
    ],
    starter: `/** The author looks like 'Ada <ada@example.com>', the time is in seconds */
function commit(message, author, time) {
  const tree = snapshot();
  const parent = readHead().commit;

  return '';
}`,
    solution: `/** The author looks like 'Ada <ada@example.com>', the time is in seconds */
function commit(message, author, time) {
  const tree = snapshot();
  const parent = readHead().commit;
  const who = author + ' ' + time + ' +0000';
  const body =
    'tree ' + tree + '\\n' +
    (parent ? 'parent ' + parent + '\\n' : '') +
    'author ' + who + '\\n' +
    'committer ' + who + '\\n' +
    '\\n' +
    message + '\\n';
  const id = store('commit', body);
  moveHead(id);
  return id;
}`,
  },
  {
    id: 'history',
    title: 'Look back',
    part: 'Tender',
    names: ['readCommit', 'history'],
    text: [
      'There is no list of commits anywhere. You only know the newest one. But each commit knows its parent, so you can walk back, one step at a time, until there is no parent.',
      'First, read a commit: cut its text at the first empty line. Above it are the facts, one per line. Below it is the message. The message can have empty lines too.',
      'Then follow the parents, and collect the commits, newest first.',
    ],
    real: {
      command: 'git log --oneline',
      output:
        '0560c59 Say thank you\n3f3b53f Write the timetable\na1bef70 Open two stations\n3c1e28a Lay the first rail',
    },
    hints: [
      "`body.indexOf('\\n\\n')` is the first empty line. Leave out the last line break of the message.",
      "To find a fact: `lines.find((line) => line.startsWith('parent '))`. It can be missing.",
      'The author line ends with a time and a zone: `/^author (.*) (\\d+) [+-]\\d{4}$/` takes it apart. Make the time a number.',
    ],
    starter: `/** Returns { tree, parent, author, time, message }. The first commit has null as parent */
function readCommit(id) {
  const body = text(load(id).content);

  return { tree: '', parent: null, author: '', time: 0, message: '' };
}

/** All commits from here back to the first: [{ id, tree, parent, … }, …] */
function history() {
  const commits = [];

  return commits;
}`,
    solution: `/** Returns { tree, parent, author, time, message }. The first commit has null as parent */
function readCommit(id) {
  const body = text(load(id).content);
  const gap = body.indexOf('\\n\\n');
  const lines = body.slice(0, gap).split('\\n');
  const fact = (name) => {
    const line = lines.find((line) => line.startsWith(name + ' '));
    return line ? line.slice(name.length + 1) : null;
  };
  const [, author, time] = fact('author').match(/^(.*) (\\d+) [+-]\\d{4}$/);
  const message = body.slice(gap + 2).replace(/\\n$/, '');
  return { tree: fact('tree'), parent: fact('parent'), author, time: Number(time), message };
}

/** All commits from here back to the first: [{ id, tree, parent, … }, …] */
function history() {
  const commits = [];
  let id = readHead().commit;
  while (id) {
    const commit = readCommit(id);
    commits.push({ id, ...commit });
    id = commit.parent;
  }
  return commits;
}`,
  },
  {
    id: 'status',
    title: 'See what changed',
    part: 'Pressure gauge',
    names: ['filesOf', 'status'],
    text: [
      'What did you change since the last commit? You never have to compare two texts. If the id is the same, the file is the same.',
      'First write `filesOf()`, which turns a tree with all its folders into one flat list: `{ "a.txt": "ce0136…", "lib/b.txt": "8ab686…" }`.',
      'Then compare two of these: the files of the last commit, and the files of a new snapshot. Return three sorted lists of paths.',
    ],
    real: { command: 'git status --short', output: ' M a.txt\n D lib/b.txt\n?? new.txt' },
    hints: [
      "`filesOf()` calls itself for folders, with a longer start: `filesOf(entry.id, folder + entry.name + '/')`.",
      'Before the first commit, the old files are just `{}`.',
      '`added`: paths that are now there and were not before. `deleted`: the other way round. `changed`: in both, with different ids. `Object.keys(files).filter(…).sort()`.',
    ],
    starter: `/** All files of a tree and its folders, as { path: id } */
function filesOf(tree, folder = '') {
  const files = {};

  return files;
}

/** Compares the disk with the last commit */
function status() {
  const now = filesOf(snapshot());

  return { added: [], changed: [], deleted: [] };
}`,
    solution: `/** All files of a tree and its folders, as { path: id } */
function filesOf(tree, folder = '') {
  const files = {};
  for (const entry of loadTree(tree)) {
    const path = folder + entry.name;
    if (entry.kind === 'folder') Object.assign(files, filesOf(entry.id, path + '/'));
    else files[path] = entry.id;
  }
  return files;
}

/** Compares the disk with the last commit */
function status() {
  const now = filesOf(snapshot());
  const last = readHead().commit;
  const before = last ? filesOf(readCommit(last).tree) : {};
  const paths = Object.keys(now).sort();
  return {
    added: paths.filter((path) => !(path in before)),
    changed: paths.filter((path) => path in before && before[path] !== now[path]),
    deleted: Object.keys(before).filter((path) => !(path in now)).sort(),
  };
}`,
  },
  {
    id: 'switch',
    title: 'Travel in time',
    part: 'Lever',
    names: ['branch', 'switchTo'],
    text: [
      'A new branch costs almost nothing: write a file with the id of the commit that you are on.',
      'Switching to a branch is the exciting part. Remove the files of the commit where you are, write the files of the commit where you want to go, and let `HEAD` point to the new branch.',
      'This is the only command that deletes files. So protect people: if something is not committed yet, throw an error, and touch nothing. Do the same if the branch does not exist.',
    ],
    real: { command: 'git switch -c try', output: "Switched to a new branch 'try'" },
    hints: [
      'All checks come first. `status()` tells you if there is work that would be lost.',
      '`Object.entries(filesOf(readCommit(id).tree))` gives you pairs of path and id. The content is `load(id).content`.',
      'Remove the old files first, then write the new ones, then write `.git/HEAD`.',
    ],
    starter: `/** Makes a branch here, but stays on the old one */
function branch(name) {

}

/** Brings the files of another branch onto the disk */
function switchTo(name) {
  const path = '.git/refs/heads/' + name;
  if (!disk.exists(path)) throw new Error('There is no branch ' + name);

}`,
    solution: `/** Makes a branch here, but stays on the old one */
function branch(name) {
  disk.write('.git/refs/heads/' + name, readHead().commit + '\\n');
}

/** Brings the files of another branch onto the disk */
function switchTo(name) {
  const path = '.git/refs/heads/' + name;
  if (!disk.exists(path)) throw new Error('There is no branch ' + name);
  const { added, changed, deleted } = status();
  if (added.length + changed.length + deleted.length > 0) {
    throw new Error('Commit your changes first');
  }
  const files = (id) => filesOf(readCommit(id).tree);
  for (const file of Object.keys(files(readHead().commit))) disk.remove(file);
  for (const [file, id] of Object.entries(files(text(disk.read(path)).trim()))) {
    disk.write(file, load(id).content);
  }
  disk.write('.git/HEAD', 'ref: refs/heads/' + name + '\\n');
}`,
  },
  {
    id: 'clone',
    title: 'Copy from far away',
    part: 'Coupling',
    names: ['clone'],
    text: [
      "The last part connects you to the world. `remote(path)` reads one file from a `.git` folder on another computer, for example `remote('HEAD')`.",
      '`HEAD` tells you the branch. `info/refs` tells you where each branch is, one per line: the id, a tab, and `refs/heads/main`.',
      'Begin with that commit. Fetch its file from `objects/`, store it as it is, and look inside: a commit names a tree and a parent, a tree names files and more trees. Fetch these too, and so on. Skip what you already have.',
      'This is a real way to clone, called the "dumb" protocol. The real Git speaks it too. In a moment, you will clone a real repository.',
    ],
    real: {
      command: 'git clone https://…/hello.git',
      output: "Cloning into 'hello'...",
    },
    hints: [
      'Write a small function `fetch(id)` inside, which calls itself. Its first line: `if (disk.exists(pathOf(id))) return`.',
      "The path on the other side is the same without `.git/`: `pathOf(id).slice('.git/'.length)`. The bytes are already compressed, so write them as they are.",
      'At the end: write `.git/HEAD`, use `moveHead()`, and write all files of the commit, as in the last step.',
    ],
    starter: `/** remote('info/refs') returns the bytes of that file on the other computer */
function clone(remote) {
  const ref = text(remote('HEAD')).trim().slice('ref: '.length);

}`,
    solution: `/** remote('info/refs') returns the bytes of that file on the other computer */
function clone(remote) {
  const ref = text(remote('HEAD')).trim().slice('ref: '.length);
  const lines = text(remote('info/refs')).split('\\n');
  const newest = lines.find((line) => line.endsWith('\\t' + ref)).split('\\t')[0];

  function fetch(id) {
    if (disk.exists(pathOf(id))) return;
    disk.write(pathOf(id), remote(pathOf(id).slice('.git/'.length)));
    const { type } = load(id);
    if (type === 'commit') {
      const { tree, parent } = readCommit(id);
      fetch(tree);
      if (parent) fetch(parent);
    }
    if (type === 'tree') for (const entry of loadTree(id)) fetch(entry.id);
  }

  fetch(newest);
  disk.write('.git/HEAD', 'ref: ' + ref + '\\n');
  moveHead(newest);
  for (const [file, id] of Object.entries(filesOf(readCommit(newest).tree))) {
    disk.write(file, load(id).content);
  }
}`,
  },
];
