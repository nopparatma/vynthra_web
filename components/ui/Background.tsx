import styles from './Background.module.css';

export type BackgroundImage = 'nebula' | 'eclipse' | 'galaxy';

interface Props {
  image?: BackgroundImage;
  /** Dark wash over the picture, 0..1 (Flutter VyBackground.scrim). */
  scrim?: number;
  children?: React.ReactNode;
}

/** Full-screen picture behind the content. The fixed layer is transparent; the picture is its absolute child. */
export default function Background({ image = 'nebula', scrim = 0.42, children }: Props) {
  return (
    <div className={styles.root}>
      <div className={styles.fixed} aria-hidden="true">
        <div className={styles.picture} style={{ backgroundImage: `url(/images/${image}.jpg)` }} />
        {scrim > 0 && <div className={styles.scrim} style={{ opacity: scrim }} />}
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
