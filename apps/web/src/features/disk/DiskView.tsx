import type { Files } from '@build-it/bench';
import { useMemo, useState } from 'react';
import { look } from '../../lib/repository.ts';
import styles from './DiskView.module.css';

/** Every file on the disk. Objects are unpacked, so that you can see what is inside. */
export default function DiskView({ files, title }: { files: Files; title: string }) {
  const shown = useMemo(() => look(files), [files]);
  const [path, setPath] = useState<string | null>(null);
  const open = shown.find((file) => file.path === path) ?? shown[0];
  const short = (path: string) =>
    path.replace(/^\.git\/objects\/(..)\/(.{5}).*$/, '.git/objects/$1/$2…');
  return (
    <section className={styles.disk} aria-label={title}>
      <h2>{title}</h2>
      {open ? (
        <div>
          <ul>
            {shown.map((file) => (
              <li key={file.path}>
                <button
                  type="button"
                  aria-pressed={file === open}
                  onClick={() => setPath(file.path)}
                >
                  <code>{short(file.path)}</code>
                  {file.type && <span>{file.type}</span>}
                </button>
              </li>
            ))}
          </ul>
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: long files scroll, also with keys */}
          <pre tabIndex={0}>{open.content || '(empty)'}</pre>
        </div>
      ) : (
        <p>Empty</p>
      )}
    </section>
  );
}
