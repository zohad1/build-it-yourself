import { STEPS } from '@build-it/git';
import styles from './Kit.module.css';
import { PARTS } from './parts.tsx';

/** From the back to the front, so that the rods lie over the wheels. */
const LAYERS = [
  'history',
  'tree',
  'readTree',
  'snapshot',
  'commit',
  'status',
  'head',
  'store',
  'clone',
  'switch',
  'name',
  'load',
];

interface Props {
  built: string[];
  /** The part that is missing right now. */
  next?: string;
  label: string;
}

/** The engine. What you have built is plastic, the rest is a drawing. */
export default function Engine({ built, next, label }: Props) {
  const parts = LAYERS.filter((id) => STEPS.some((step) => step.id === id));
  return (
    <svg className={styles.engine} viewBox="-124 18 720 264" role="img" aria-label={label}>
      {parts.map((id) => (
        <g key={id} data-built={built.includes(id)} data-next={id === next}>
          {PARTS[id]?.shape}
        </g>
      ))}
    </svg>
  );
}
