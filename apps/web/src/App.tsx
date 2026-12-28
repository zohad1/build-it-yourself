import { STEPS } from '@build-it/git';
import { lazy, Suspense, useEffect, useState } from 'react';
import styles from './App.module.css';
import Start from './features/start/Start.tsx';

// The editor is the largest piece, and the first page does not need it.
const Workshop = lazy(() => import('./features/workshop/Workshop.tsx'));
const Shell = lazy(() => import('./features/shell/Shell.tsx'));

const place = () => location.hash.slice(1);

export default function App() {
  const [id, setId] = useState(place);
  useEffect(() => {
    const go = () => {
      setId(place());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);

  const step = STEPS.findIndex((step) => step.id === id);
  return (
    <div className={styles.page}>
      <Suspense fallback={<p className={styles.wait}>Opening the box…</p>}>
        {step >= 0 ? <Workshop key={id} index={step} /> : id === 'run' ? <Shell /> : <Start />}
      </Suspense>
      <footer className={styles.footer}>
        <p>Your code runs in a sealed frame in this browser, and is saved only here.</p>
        <a href="https://github.com/zohad1/build-it-yourself">Source code and method</a>
      </footer>
    </div>
  );
}
