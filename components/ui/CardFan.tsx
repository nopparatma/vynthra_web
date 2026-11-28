import styles from './CardFan.module.css';

interface Props {
  /** Pictures for the left and right cards. Omitted ones show the card back. */
  faces?: [string?, string?];
  size?: 's' | 'm';
}

const BACK = '/images/card_back.png';

/** Three cards fanned out: a card back in the middle, the others tilted 14 degrees either way. */
export default function CardFan({ faces = [], size = 'm' }: Props) {
  return (
    <div className={`${styles.fan} ${size === 's' ? styles.small : styles.medium}`} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element */}
      <img className={`${styles.card} ${styles.left}`} src={faces[0] ?? BACK} alt="" draggable={false} />
      <img className={`${styles.card} ${styles.right}`} src={faces[1] ?? BACK} alt="" draggable={false} />
      <img className={`${styles.card} ${styles.middle}`} src={BACK} alt="" draggable={false} />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
