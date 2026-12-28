import type { Files, Problem } from '@build-it/bench';
import { STEPS } from '@build-it/git';
import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react';
import Engine from '../../kit/Engine.tsx';
import { download, stations } from '../../lib/repository.ts';
import { run } from '../../lib/run.ts';
import DiskView from '../disk/DiskView.tsx';
import { partsOf, useSession } from '../store.ts';
import styles from './Shell.module.css';

interface Line {
  command: string;
  output: string;
  problem?: Problem;
}

const IDEAS = [
  'git init',
  'echo "My first file" > hello.txt',
  'git status',
  'git commit -m "Say hello"',
  'git log',
];

const EVERY = STEPS.map(({ id }) => id);

/** A command line, run by the parts that you wrote. */
export default function Shell() {
  const kept = useSession((session) => session.kept);
  const [lines, setLines] = useState<Line[]>([]);
  const [files, setFiles] = useState<Files>(new Map());
  const [typed, setTyped] = useState('');
  const [isBusy, setBusy] = useState(false);
  const back = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const own = STEPS.filter(({ id }) => kept[id] !== undefined).length;
  const stops = stations(files).slice(0, 5).reverse();
  const idea = IDEAS.find((idea) => !lines.some(({ command }) => command === idea));

  const type = async (command: string) => {
    if (!command.trim() || isBusy) return;
    setBusy(true);
    setTyped('');
    back.current = 0;
    let line: Line = {
      command,
      output: '',
      problem: { message: 'It never came back. Is there a loop?' },
    };
    const task = {
      kind: 'shell',
      line: command,
      files,
      now: Math.floor(Date.now() / 1000),
    } as const;
    await run(partsOf(kept), 0, task, (message) => {
      if (message.kind === 'shell') {
        const { output, problem, logs } = message;
        line = { command, output: [...logs, output].join('\n'), ...(problem && { problem }) };
        setFiles(message.files);
      } else if (message.kind === 'broken') line = { command, output: '', problem: message };
    });
    setLines((lines) => [...lines, line]);
    setBusy(false);
    input.current?.scrollIntoView({ block: 'nearest' });
  };

  const walk = (event: KeyboardEvent) => {
    const way = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!way) return;
    event.preventDefault();
    back.current = Math.min(Math.max(back.current + way, 0), lines.length);
    setTyped(lines.at(-back.current || lines.length)?.command ?? '');
  };

  return (
    <main className={styles.shell}>
      <nav>
        <a href="#start">All parts</a>
      </nav>
      <h1>Drive your Git</h1>
      <p className={styles.own}>
        {own === STEPS.length
          ? 'Every command here runs only code that you wrote.'
          : `${own} of 12 parts are yours. Ours stand in for the others.`}
      </p>

      <div className={styles.railway}>
        <div>
          <Engine built={EVERY} label="The finished engine" />
        </div>
        <ol aria-label="Your last commits">
          {stops.map(({ id, message }) => (
            <li key={id}>
              <code>{id.slice(0, 7)}</code>
              <span>{message}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.desk}>
        <section className={styles.terminal} aria-label="Command line">
          <div role="log">
            {lines.length === 0 && <p>Type help to see what works here.</p>}
            {lines.map(({ command, output, problem }, i) => (
              <div key={i}>
                <b>$ {command}</b>
                {output && <pre>{output}</pre>}
                {problem && <pre className={styles.problem}>{problem.message}</pre>}
              </div>
            ))}
          </div>
          <form
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              void type(typed);
            }}
          >
            <label htmlFor="command">$</label>
            <input
              ref={input}
              id="command"
              aria-label="Command"
              value={typed}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(event) => setTyped(event.target.value)}
              onKeyDown={walk}
            />
          </form>
          {idea && (
            <button type="button" className={styles.idea} onClick={() => void type(idea)}>
              Try: <code>{idea}</code>
            </button>
          )}
        </section>
        <div className={styles.side}>
          <DiskView files={files} title="The disk" />
          <div className={styles.actions}>
            <button
              type="button"
              className="button"
              data-plain
              onClick={() => {
                setFiles(new Map());
                setLines([]);
              }}
            >
              Start again
            </button>
            <button
              type="button"
              className="button"
              disabled={stops.length === 0}
              onClick={() => download(files, 'my-repository')}
            >
              Download for the real Git
            </button>
          </div>
          <div className={styles.proof}>
            <h2>Now the proof</h2>
            <p>
              Unpack the download, open a terminal in its folder, and ask the real Git. Your Git has
              no index, a list that the real one keeps to be faster. <code>git reset</code> makes
              it.
            </p>
            <pre>{'git fsck --strict\ngit log\ngit reset'}</pre>
            <p>
              Or type <code>git clone hello</code> above. The real Git can clone the same files:
            </p>
            <pre>{`git clone ${location.origin}/hello.git`}</pre>
          </div>
        </div>
      </div>
    </main>
  );
}
