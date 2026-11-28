import styles from './HeroBand.module.css';

export default function HeroBand({ children }: { children?: React.ReactNode }) {
  return (
    <div className={styles.band}>
      <div className={styles.inner}>{children}</div>
    </div>
  );
}
