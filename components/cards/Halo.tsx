import { useId } from 'react';
import styles from './Halo.module.css';

const GLOW = 43;

/**
 * Sunburst halo behind a raised card (Flutter VyHaloPainter). `size` is the diameter of the ring disc;
 * the glow and rays spill outside it, so the SVG overflows its box.
 */
export default function Halo({ size }: { size: number }) {
  const gid = `vy-halo-${useId().replace(/:/g, '')}`;
  const r = size / 2;
  const box = size + GLOW * 2;
  const c = box / 2;
  const rays = Array.from({ length: 36 }, (_, j) => {
    const a = (j * 10 * Math.PI) / 180;
    const long = j % 3 === 0;
    const r1 = r + 6;
    const r2 = r + (long ? 22 : 14);
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    return (
      <line
        key={j}
        x1={c + dx * r1}
        y1={c + dy * r1}
        x2={c + dx * r2}
        y2={c + dy * r2}
        stroke="#e9d18b"
        strokeOpacity={long ? 0.85 : 0.5}
        strokeWidth={long ? 1.4 : 1}
      />
    );
  });
  return (
    <svg className={styles.halo} width={box} height={box} viewBox={`0 0 ${box} ${box}`} aria-hidden="true">
      <defs>
        <radialGradient id={gid}>
          <stop offset="0" stopColor="#fbefc4" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#e9d18b" stopOpacity="0.2" />
          <stop offset="1" stopColor="#e9d18b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={r + GLOW} fill={`url(#${gid})`} />
      <circle cx={c} cy={c} r={r} fill="#080710" fillOpacity={0.55} />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#e9d18b" strokeOpacity={0.95} strokeWidth={1.4} />
      <circle cx={c} cy={c} r={r - 8} fill="none" stroke="#e9d18b" strokeOpacity={0.5} strokeWidth={0.8} />
      {rays}
    </svg>
  );
}
