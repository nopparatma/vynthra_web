'use client';

import { TOPICS } from '@/lib/ritual/houses';
import styles from './TopicChips.module.css';

interface Props {
  value: number | null;
  onChange(house: number | null): void;
}

export default function TopicChips({ value, onChange }: Props) {
  return (
    <div className={styles.chips}>
      {TOPICS.map((t) => {
        const on = value === t.house;
        return (
          <button
            key={t.house}
            type="button"
            className={on ? `${styles.chip} ${styles.on}` : styles.chip}
            aria-pressed={on}
            onClick={() => onChange(on ? null : t.house)}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
