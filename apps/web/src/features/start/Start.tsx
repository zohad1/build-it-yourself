import { STEPS } from '@build-it/git';
import Engine from '../../kit/Engine.tsx';
import Sprue from '../../kit/Sprue.tsx';
import { useSession } from '../store.ts';
import styles from './Start.module.css';

export default function Start() {
  const kept = useSession((session) => session.kept);
  const built = STEPS.filter(({ id }) => kept[id] !== undefined).map(({ id }) => id);
  const next = STEPS.find(({ id }) => !built.includes(id));
  return (
    <main className={styles.start}>
      <div className={styles.cover}>
        <h1>Build your own Git</h1>
        <p>
          Twelve parts, about ten lines each. You write them here, tests turn green, and at the end
          the <strong>real Git</strong> can read what yours has made.
        </p>
        <div className={styles.actions}>
          {next ? (
            <a className="button" href={`#${next.id}`}>
              {built.length === 0
                ? 'Cut off the first part'
                : `Go on with part ${STEPS.indexOf(next) + 1}`}
            </a>
          ) : (
            <a className="button" href="#run">
              Drive your Git
            </a>
          )}
          {next && (
            <a className="button" data-plain href="#run">
              See it finished
            </a>
          )}
        </div>
        <div className={styles.engine}>
          <Engine
            built={built}
            {...(next && { next: next.id })}
            label={`A steam engine. ${built.length} of ${STEPS.length} parts are built`}
          />
        </div>
      </div>
      <nav aria-label="Parts">
        <Sprue built={built} />
      </nav>
      <p className={styles.need}>
        You need a little JavaScript: functions, loops and lists. You do not need to install
        anything, and you do not need to know Git from the inside. That is what you will find out.
      </p>
    </main>
  );
}
