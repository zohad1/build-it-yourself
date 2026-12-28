import { STEPS } from '@build-it/git';
import styles from './Kit.module.css';
import { PARTS } from './parts.tsx';

const COLUMNS = 4;
const [WIDTH, HEIGHT] = [190, 150];

/** The frame that holds the parts, as it comes out of the box. */
export default function Sprue({ built }: { built: string[] }) {
  const rows = Math.ceil(STEPS.length / COLUMNS);
  const [width, height] = [COLUMNS * WIDTH, rows * HEIGHT];
  return (
    <div className={styles.sprue}>
      <svg viewBox={`-12 -12 ${width + 24} ${height + 24}`} aria-hidden="true">
        <g className={styles.runner}>
          <rect width={width} height={height} rx="22" />
          {Array.from({ length: rows - 1 }, (_, i) => (
            <path key={i} d={`M0 ${(i + 1) * HEIGHT}H${width}`} />
          ))}
          {Array.from({ length: COLUMNS - 1 }, (_, i) => (
            <path key={i} d={`M${(i + 1) * WIDTH} 0V${height}`} />
          ))}
        </g>
        {STEPS.map(({ id }, i) => {
          const [x, y, w, h] = PARTS[id]?.box ?? [0, 0, 1, 1];
          const scale = Math.min(128 / w, 84 / h, 1.35);
          const [cx, cy] = [
            ((i % COLUMNS) + 0.5) * WIDTH,
            (Math.floor(i / COLUMNS) + 0.5) * HEIGHT,
          ];
          const top = (h * scale) / 2 - 6;
          const place = `translate(${cx} ${cy}) scale(${scale}) translate(${-x - w / 2} ${-y - h / 2})`;
          return (
            <g key={id} data-built={!built.includes(id)}>
              <path
                className={styles.gate}
                d={`M${cx} ${cy - HEIGHT / 2}V${cy - top}M${cx} ${cy + HEIGHT / 2}V${cy + top}`}
              />
              <g transform={place}>{PARTS[id]?.shape}</g>
            </g>
          );
        })}
      </svg>
      <ol>
        {STEPS.map(({ id, title, part }, i) => (
          <li key={id}>
            <a href={`#${id}`} aria-label={`${i + 1}. ${title}. ${part}`}>
              <span>{i + 1}</span>
              <strong>{title}</strong>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
