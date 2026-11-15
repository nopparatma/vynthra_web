import styles from './Progress.module.css';

interface Props {
  label: string;
  /** 0..1 */
  value: number;
  live?: boolean;
}

/** Thin gold progress line with a caption above it. */
export default function Progress({ label, value, live = true }: Props) {
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className={styles.root}>
      <div className={styles.label}>{label}</div>
      <div className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-label={label}>
        <div className={live ? `${styles.bar} ${styles.live}` : `${styles.bar} ${styles.idle}`} style={{ width: `${v * 100}%` }} />
      </div>
    </div>
  );
}
