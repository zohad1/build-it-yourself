# Build It Yourself

**Write your own Git in the browser, in twelve small parts.** Tests turn green, the parts go on the engine, and at the end the real Git can read what yours has made.

**[Open build-it-yourself-teal.vercel.app](https://build-it-yourself-teal.vercel.app)**

[![CI](https://github.com/zohad1/build-it-yourself/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/build-it-yourself/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-ff5a26)](LICENSE)

![A learner writes part seven. The tests turn green, and the headlamp goes on the engine](docs/images/demo.webp)

## Why

Most people use Git every day and are a little afraid of it. The fear goes away when you see how small the idea is: files named by their content, lists of names, and commits that know their parent. You need about 170 lines to build it, and you never forget what you have built.

There is nothing to install, no account and no server.

## What you build

| | Part | You learn |
| --- | --- | --- |
| 1 | Give things a name | Content becomes a name of 40 letters |
| 2 | Put them in a store | Where Git keeps everything |
| 3 | Get them back | How a file is packed |
| 4 | Describe a folder | Trees, and the sorting trap |
| 5 | Read a folder | Walking through raw bytes |
| 6 | Take a snapshot | One name for a whole project |
| 7 | Know where you are | A branch is a file with one line |
| 8 | Make a commit | Who, when, why, and what came before |
| 9 | Look back | History is a chain |
| 10 | See what changed | Why Git is so fast |
| 11 | Travel in time | Switching without losing work |
| 12 | Copy from far away | Cloning a real repository |

You need a little JavaScript: functions, loops and lists.

| The parts in their frame | Drive your own Git | On a phone |
| --- | --- | --- |
| ![Five parts are cut off and on the engine](docs/images/start.webp) | ![A terminal that runs the learner's code](docs/images/run.webp) | <img src="docs/images/phone.webp" alt="Part six on a phone" width="200"> |

## Is it really Git?

Yes, and this is tested on every change:

- The names in the tests came from the real Git, not from this project.
- A repository made with the twelve solutions passes `git fsck --strict`, and `git log` shows its history.
- The real `git clone` and yours copy the same repository, and end at the same commit.

It is a small Git. It has no index, no merge, no file permissions, and no packed files.

## How it works

- [Step by step, with the reasons](docs/how-it-works.md)
- [Architecture and security](docs/architecture.md)
- [Four places to run a learner's code, measured](docs/adr/0001-run-code-in-a-sealed-frame.md)
- [Design notes and references](docs/design.md)

Built with TypeScript, React and CodeMirror.

## Run it

You need Node 22.18 or newer.

```bash
git clone https://github.com/zohad1/build-it-yourself.git
cd build-it-yourself
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests every lesson, twelve typical mistakes, and the result with the real Git |
| `npm run build && npm run test:e2e` | Builds all parts in a browser, on desktop and phone sizes. Needs Chrome |
| `node packages/git/make-hello.ts` | Makes the repository that people clone, with the real Git |

## Licence

[MIT](LICENSE)
