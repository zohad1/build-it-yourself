import type { Problem } from '@build-it/bench';
import { useState } from 'react';
import DiskView from '../disk/DiskView.tsx';
import type { Result } from '../store.ts';
import styles from './Results.module.css';

const MARK = { good: '✓', bad: '✗', running: '…' };
const WORD = { good: 'passed', bad: 'failed', running: 'running' };

export function Trouble({ problem }: { problem: Problem }) {
  const { message, line, got, expected } = problem;
  return (
    <div className={styles.trouble}>
      <p>
        {message}
        {line && <span> (line {line})</span>}
      </p>
      {expected !== undefined && (
        <dl>
          <div>
            <dt>Your code gave</dt>
            <dd>
              <pre>{got || '(nothing)'}</pre>
            </dd>
          </div>
          <div>
            <dt>It should be</dt>
            <dd>
              <pre>{expected || '(nothing)'}</pre>
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export default function Results({
  results,
  broken,
}: {
  results: Result[];
  broken: Problem | null;
}) {
  const [chosen, choose] = useState<number | null>(null);
  if (broken) return <Trouble problem={broken} />;
  const firstBad = results.findIndex(({ state }) => state === 'bad');
  // Show the first problem, unless somebody looks at something else.
  const open = chosen ?? firstBad;
  return (
    <ol className={styles.results} aria-label="Tests">
      {results.map(({ name, state, problem, logs, files }, i) => (
        <li key={name} data-state={state}>
          <button
            type="button"
            aria-expanded={open === i}
            onClick={() => choose(open === i ? -1 : i)}
          >
            <span aria-hidden="true">{MARK[state]}</span> {name}
            <span className={styles.word}>{WORD[state]}</span>
          </button>
          {open === i && (
            <div className={styles.detail}>
              {problem && <Trouble problem={problem} />}
              {logs.length > 0 && (
                <>
                  <h2>Your console</h2>
                  <pre>{logs.join('\n')}</pre>
                </>
              )}
              {files.size > 0 && <DiskView files={files} title="The disk after this test" />}
              {!problem && logs.length === 0 && files.size === 0 && <p>Nothing to see here.</p>}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
