import Glass from './Glass';
import styles from './GlassPair.module.css';

interface Props {
  left: string;
  right: string;
  onLeft: () => void;
  onRight: () => void;
}

/** Two equal ways out, side by side in one glass capsule. */
export default function GlassPair({ left, right, onLeft, onRight }: Props) {
  return (
    <Glass radius={29} tint={0.1} className={styles.pair}>
      <div className={styles.row}>
        <button type="button" className={styles.half} onClick={onLeft}>
          {left}
        </button>
        <span className={styles.divider} aria-hidden="true" />
        <button type="button" className={styles.half} onClick={onRight}>
          {right}
        </button>
      </div>
    </Glass>
  );
}
