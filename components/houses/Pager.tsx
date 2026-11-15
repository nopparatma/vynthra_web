import type { Position } from '@/lib/types';
import Glass from '@/components/ui/Glass';
import styles from './Reading.module.css';

interface Props {
  index: number;
  positions: Position[];
  onPrev(): void;
  onNext(): void;
  onFinish(): void;
}

const COUNT = 12;
const DOT_H = 6;
const GAP = 2.5;
const dotW = (active: boolean) => (active ? 18 : 6);
const TOTAL = COUNT * GAP * 2 + (COUNT - 1) * 6 + 18;

/** The twelve dots as one SVG: it scales down as a whole when the last house's wider button takes the room. */
function Dots({ index }: { index: number }) {
  const rects = Array.from({ length: COUNT }, (_, j) => {
    // each dot has GAP either side; the active one is 12 wider than the rest
    const x = GAP + j * (6 + 2 * GAP) + (j > index ? 12 : 0);
    return (
      <rect
        key={j}
        x={x}
        y={0}
        width={dotW(j === index)}
        height={DOT_H}
        rx={3}
        fill={j === index ? '#e9d18b' : j < index ? 'rgba(233, 209, 139, 0.55)' : 'rgba(255, 255, 255, 0.28)'}
      />
    );
  });
  return (
    <svg className={styles.dots} viewBox={`0 0 ${TOTAL} ${DOT_H}`} style={{ maxWidth: TOTAL }} aria-hidden="true">
      {rects}
    </svg>
  );
}

/** One glass capsule to walk the houses: back, where you are among the twelve, on. */
export default function Pager({ index, positions, onPrev, onNext, onFinish }: Props) {
  const last = index === COUNT - 1;
  const name = (i: number) => positions[i]?.name?.th ?? '';
  return (
    <Glass radius={29} tint={0.1} padding="0 6px" className={styles.pager}>
      <div className={styles.pagerRow}>
        <button
          type="button"
          className={`${styles.round} ${styles.roundPlain}`}
          disabled={index === 0}
          aria-label={index === 0 ? 'ไม่มีเรือนก่อนหน้า' : `อ่านเรือนก่อนหน้า ${name(index - 1)}`}
          onClick={onPrev}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className={styles.pagerMid}>
          <Dots index={index} />
          <div className={styles.pagerNext}>{last ? 'เรือนสุดท้าย' : `ถัดไป: ${name(index + 1)}`}</div>
        </div>
        {last ? (
          <button type="button" className={styles.finish} onClick={onFinish}>
            จบการอ่านไพ่
          </button>
        ) : (
          <button
            type="button"
            className={`${styles.round} ${styles.roundGold}`}
            aria-label={`อ่านเรือนถัดไป ${name(index + 1)}`}
            onClick={onNext}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
    </Glass>
  );
}
