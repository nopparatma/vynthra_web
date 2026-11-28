import styles from './HeroBand.module.css';

/** The nebula picture at the top of a page, fading into the page colour. It scrolls with the page. */
export default function HeroBand({ children }: { children?: React.ReactNode }) {
  return (
    <div className={styles.band}>
      <div className={styles.inner}>{children}</div>
    </div>
  );
}
