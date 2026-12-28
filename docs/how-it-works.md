# How it works

## A lesson

A lesson is data: a text, a starter, three hints, a solution, and the names of its functions. Its tests are next to it. Every part uses the parts before it, so the program grows.

If you skip a part, or break it later, the next lessons still work. They use the last code of yours that passed every test, or else the solution.

## A run

1. The page puts one program together: a small runtime, then every part in a scope of its own.
2. A new sealed frame starts a worker with this program.
3. The worker says "test 1 begins", runs it on an empty disk, and sends back the result, the console and the disk.
4. If the worker says nothing for three seconds, the frame is removed. The test that had begun is the one that never ends.

## Failed tests that help

- Bytes are shown as text, and what cannot be seen is written out: `blob 6\0hello\n`.
- Both values stand side by side.
- Errors name the line in *your* code. The program knows on which line your part begins.
- Each test says what it looks at: "The 'ü' needs two bytes".

To see if the tests are good, twelve typical mistakes are planted in the solutions. Each of them must be found.

## Questions that people ask

**Is the reference in the tests not the same code twice?** The tests have a second, separate Git that prepares things for them. If a lesson needs a stored file, it does not use the learner's own `store()`. So a mistake shows up in the part where it was made.

**Where do the expected names come from?** From the real Git, typed in once: `git hash-object`, `git mktree`, `git write-tree` and `git commit`.

**Why JavaScript?** It runs in every browser at full speed, and many people know a little of it.

**Why does cloning work without a server?** Git has an old and simple protocol, called "dumb", that only reads plain files. The repository is in the public folder of the site. The real `git clone` can read it too.

**Why does the real Git show strange things before `git reset`?** It keeps a list of files, the index. This Git has none, because every lesson works without it.

**What would you do next?** A second track. The runtime knows nothing about Git, so a small database would only need new lessons and tests. I would also watch five people use it, because no learner has tested it yet.
