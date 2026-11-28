import styles from './CardFan.module.css';

interface Props {
  size?: 's' | 'm';
}

const BACK = '/images/card_back.png';

export default function CardFan({ size = 'm' }: Props) {
  return (
    <div className={`${styles.fan} ${size === 's' ? styles.small : styles.medium}`} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element */}
      <img className={`${styles.card} ${styles.left}`} src={BACK} alt="" draggable={false} />
      <img className={`${styles.card} ${styles.right}`} src={BACK} alt="" draggable={false} />
      <img className={`${styles.card} ${styles.middle}`} src={BACK} alt="" draggable={false} />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
