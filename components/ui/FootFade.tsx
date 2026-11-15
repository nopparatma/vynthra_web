import styles from './FootFade.module.css';

/** Soft fade behind the controls at the foot of a screen. */
export default function FootFade({ height = 216 }: { height?: number }) {
  return <div className={styles.fade} style={{ height }} aria-hidden="true" />;
}
