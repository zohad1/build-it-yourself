import { STEPS, type Step } from '@build-it/git';
import { useState } from 'react';
import Engine from '../../kit/Engine.tsx';
import { codeOf, useSession } from '../store.ts';
import Editor from './Editor.tsx';
import Results from './Results.tsx';
import Rich from './Rich.tsx';
import styles from './Workshop.module.css';

const TOOLS = [
  ['disk.read(path)', 'the bytes of a file'],
  ['disk.write(path, content)', 'text or bytes'],
  ['disk.remove(path)', 'deletes a file'],
  ['disk.exists(path)', 'true or false'],
  ['disk.isFolder(path)', 'true or false'],
  ['disk.list(folder)', "the names inside. '' is the top"],
  ['join(a, b, …)', 'texts and bytes in one row of bytes'],
  ['text(bytes)', 'bytes to text'],
  ['bytes(text)', 'text to bytes'],
  ['sha1(bytes)', '40 letters and digits'],
  ['deflate(bytes)', 'makes it smaller'],
  ['inflate(bytes)', 'makes it whole again'],
  ['hexToBytes(id)', '40 letters to 20 bytes'],
  ['bytesToHex(bytes)', '20 bytes to 40 letters'],
  ['console.log(value)', 'shown below the test'],
] as const;

function Hints({ id, hints, solution }: Step) {
  const open = useSession((session) => session.hints[id] ?? 0);
  const openHint = useSession((session) => session.openHint);
  const words = ['Give me a hint', 'Another hint', 'One more hint', 'Show me the answer'];
  return (
    <div className={styles.hints}>
      {hints.slice(0, open).map((hint) => (
        <Rich key={hint} text={hint} />
      ))}
      {open > hints.length ? (
        <pre className={styles.answer}>{solution}</pre>
      ) : (
        <button type="button" className="button" data-plain onClick={() => openHint(id)}>
          {words[open]}
        </button>
      )}
    </div>
  );
}

export default function Workshop({ index }: { index: number }) {
  const step = STEPS[index] as Step;
  const { id, title, part, text, real, starter } = step;
  const { drafts, kept, broken, results, ran, isRunning, write, test } = useSession();
  const [version, setVersion] = useState(0);
  const built = STEPS.filter((step) => kept[step.id] !== undefined).map((step) => step.id);
  const isGreen =
    ran === id &&
    !isRunning &&
    results.length > 0 &&
    !broken &&
    results.every((r) => r.state === 'good');
  const problem = ran === id ? (broken ?? results.find((r) => r.problem)?.problem) : undefined;
  const next = STEPS[index + 1];

  return (
    <main className={styles.workshop}>
      <nav className={styles.steps} aria-label="Parts">
        <a href="#start">All parts</a>
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.id}>
              <a
                href={`#${step.id}`}
                aria-label={`${i + 1}. ${step.title}${built.includes(step.id) ? ', built' : ''}`}
                aria-current={i === index ? 'step' : undefined}
                data-built={built.includes(step.id)}
              >
                {i + 1}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className={styles.sheet}>
        <Engine
          built={built}
          next={id}
          label={`The engine with ${built.length} of ${STEPS.length} parts. Now: ${part}`}
        />
        <h1>
          <span>{index + 1}</span> {title}
        </h1>
        {text.map((paragraph) => (
          <Rich key={paragraph} text={paragraph} />
        ))}
        <figure className={styles.real}>
          <figcaption>The real Git does the same</figcaption>
          <pre>
            <b>$ {real.command}</b>
            {`\n${real.output}`}
          </pre>
        </figure>
        <Hints {...step} />
      </div>

      <div className={styles.bench}>
        <Editor
          key={version}
          code={codeOf(drafts, id)}
          label={`Your code for part ${index + 1}`}
          badLine={problem?.line}
          onChange={(code) => write(id, code)}
          onRun={() => void test(id)}
        />
        <div className={styles.actions}>
          <button type="button" className="button" onClick={() => void test(id)}>
            Run the tests
          </button>
          <span className={styles.keys}>or Ctrl + Enter</span>
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              write(id, starter);
              setVersion((version) => version + 1);
            }}
          >
            Start this part again
          </button>
        </div>
        <details className={styles.tools}>
          <summary>Tools you can use</summary>
          <dl>
            {TOOLS.map(([name, what]) => (
              <div key={name}>
                <dt>
                  <code>{name}</code>
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
          <p>And every function from the parts before this one.</p>
        </details>
        <div role="status">
          {isGreen && (
            <div className={styles.done}>
              <p>
                <strong>{part} on.</strong> {next ? 'It holds.' : 'Your Git is complete.'}
              </p>
              <a className="button" href={next ? `#${next.id}` : '#run'}>
                {next ? `Next: ${next.title}` : 'Drive it'}
              </a>
            </div>
          )}
        </div>
        {ran === id && <Results results={results} broken={broken} />}
      </div>
    </main>
  );
}
