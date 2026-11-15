import type { Card } from '@/lib/types';
import CardFace from './CardFace';
import styles from './RaisedCard.module.css';

interface Props {
  card: Card;
  width: number;
  height: number;
}

/** The card held up in the middle: a gold frame and a warm glow. */
export default function RaisedCard({ card, width, height }: Props) {
  return (
    <div className={styles.raised} style={{ width, height }}>
      <CardFace card={card} radius={10} starSize={34} />
      <span className={styles.frame} aria-hidden="true" />
    </div>
  );
}
