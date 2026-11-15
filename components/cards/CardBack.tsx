import styles from './CardBack.module.css';

/** Back of a card (Flutter VyCardBack). */
export default function CardBack({ radius = 6 }: { radius?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.image} style={{ borderRadius: radius }} src="/images/card_back.png" alt="" draggable={false} />
  );
}
