import { HOUSE_COUNT } from '@/lib/ritual/constants';
import { HOUSE_SHORT } from '@/lib/ritual/houses';
import styles from './HouseWheel.module.css';

/** `count` points on a circle, the first at 12 o'clock, going clockwise (y grows downwards). */
export function wheelPoints(count: number, cx: number, cy: number, r: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    return { x: cx + r * Math.sin(angle), y: cy - r * Math.cos(angle) };
  });
}

const W = 390;
const H = 400;
const CX = W / 2;
const CY = H / 2;
const R_OUT = 132;
const R_IN = 100;

/** The 12 houses around the logo: numbers on the ring, short names outside it. */
export default function HouseWheel() {
  const numbers = wheelPoints(HOUSE_COUNT, CX, CY, 116);
  const names = wheelPoints(HOUSE_COUNT, CX, CY, 164);
  const houses = Array.from({ length: HOUSE_COUNT }, (_, i) => i);

  return (
    <svg className={styles.wheel} viewBox={`0 0 ${W} ${H}`} role="group">
      <circle cx={CX} cy={CY} r={R_OUT} className={styles.ring} />
      <circle cx={CX} cy={CY} r={R_IN} className={styles.disc} />
      {houses.map((i) => {
        const a = spoke(i, R_IN);
        const b = spoke(i, R_OUT);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={styles.spoke} />;
      })}
      <image href="/images/vynthra_logo.png" x={CX - 77} y={CY - 77} width={154} height={154} />
      {numbers.map((p, i) => (
        <text key={i} x={p.x} y={p.y} className={styles.number} textAnchor="middle" dominantBaseline="central">
          {i + 1}
        </text>
      ))}
      {names.map((p, i) => (
        <text key={i} x={p.x} y={p.y} className={styles.name} textAnchor="middle" dominantBaseline="central">
          {HOUSE_SHORT[i]}
        </text>
      ))}
    </svg>
  );
}

/** Spokes sit halfway between two houses, so they are offset by half a step. */
function spoke(i: number, r: number): { x: number; y: number } {
  const angle = (2 * Math.PI * (i + 0.5)) / HOUSE_COUNT;
  return { x: CX + r * Math.sin(angle), y: CY - r * Math.cos(angle) };
}
