import CardBack from '@/components/cards/CardBack';
import CardFace from '@/components/cards/CardFace';
import GoldButton from '@/components/ui/GoldButton';
import GoldLink from '@/components/ui/GoldLink';
import type { RitualState } from '@/lib/ritual/engine';
import { HOUSE_SHORT } from '@/lib/ritual/houses';
import { tileKind, TILE_LABEL } from '@/lib/ritual/view';
import styles from './FocusCard.module.css';

interface Props {
  state: RitualState;
  onRetry(house: number): void;
}

/** The house the visitor asked about, set apart above the grid. Nothing without a focus. */
export default function FocusCard({ state, onRetry }: Props) {
  const house = state.focus;
  const card = house === null ? undefined : state.cards[house];
  if (house === null || !card) return null;

  const kind = tileKind(state, house);
  const faceUp = kind !== 'down' && kind !== 'turning';

  return (
    <section className={styles.card}>
      <div className={styles.image}>{faceUp ? <CardFace card={card} radius={7} /> : <CardBack radius={7} />}</div>
      <div className={styles.body}>
        <span className={styles.pill}>เรื่องในใจคุณ</span>
        <p className={styles.number}>เรือนที่ {house + 1}</p>
        <h2 className={styles.name}>{HOUSE_SHORT[house]}</h2>
        <p className={styles.cardName}>{card.name?.th}</p>
        <p className={styles.note}>เปิดให้ก่อนเพราะคุณอธิษฐานถึงเรื่องนี้ จากนั้นไพ่เปิดเรียงจากเรือนที่ 1</p>
        {kind === 'ready' || kind === 'read' ? (
          <GoldLink href={`/houses/reading/${house + 1}`}>อ่านเลย</GoldLink>
        ) : kind === 'failed' ? (
          <GoldButton onClick={() => onRetry(house)}>{TILE_LABEL.failed}</GoldButton>
        ) : (
          <p className={styles.waiting}>กำลังอ่านไพ่ของคุณ</p>
        )}
      </div>
    </section>
  );
}
