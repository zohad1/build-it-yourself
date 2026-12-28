# Architecture

```text
page                                   sealed frame (no origin)      worker
────                                   ────────────────────────      ──────
editor ─► store ─► assemble ─────────► sandbox.js ─────────────────► runtime + your parts
             ▲                              │                          │ tests, disk, shell
             └──────── messages ◄───────────┴────────── messages ◄─────┘
```

There is no server. All files are static, and the progress is in the storage of the browser.

## Folders

```text
packages/bench/    The workbench. Knows nothing about Git
  src/             disk, tools, expect, show, runtime, assemble, messages, node (for tests)
packages/git/      The track
  src/             steps (texts and code), tests, truth (the second Git), shell, build
  make-hello.ts    Makes the repository that people clone
apps/web/
  public/          sandbox.html, sandbox.js, hello.git
  src/kit/         The engine and its frame. Every part is drawn once
  src/features/    start, workshop, disk, shell, store
  src/lib/         run (frames), repository (looks inside, makes the zip)
  tests/e2e/       Playwright, on desktop and phone sizes
```

## Rules

- `packages/bench` imports nothing from `packages/git`.
- The runtime is one script, built with esbuild. The site and the tests in Node use the same one.
- Messages between page and worker have one type, in `messages.ts`.

## Security

A learner's code is their own, but people also paste code that they found somewhere. So it gets nothing:

| Lock | What it stops |
| --- | --- |
| `sandbox="allow-scripts"` | The frame has no origin: no storage, no cookies, no access to the page |
| Content policy of the frame | No connections of any kind |
| Content policy of the site | The same again, for connections to other places |
| Worker, and removing the frame | Loops that never end |

A test starts a real server and lets the code try fetch, XHR, WebSocket, EventSource, `import()` and `importScripts()`. Nothing may arrive. When both policies were weakened by hand, the test failed, as it should.
