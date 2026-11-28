'use client';

import Link from 'next/link';
import { useLayoutEffect, useState } from 'react';
import CardBack from '@/components/cards/CardBack';
import CardFace from '@/components/cards/CardFace';
import { HOUSE_COUNT } from '@/lib/ritual/constants';
import type { RitualState } from '@/lib/ritual/engine';
import { HOUSE_SHORT } from '@/lib/ritual/houses';
import { tileKind, TILE_LABEL, type TileKind } from '@/lib/ritual/view';
import styles from './HouseGrid.module.css';

/**
 * Cards that have already been turned face up. Module level on purpose: pages are hidden with
 * <Activity> rather than unmounted, and a card must flip once, not every time the page is shown.
 */
const turned = new Set<string>();

const LABEL_STYLE: Record<TileKind, string> = {
  down: styles.labelFocus,
  turning: styles.labelBusy,
  waiting: styles.labelBusy,
  ready: styles.labelReady,
  read: styles.labelDone,
  failed: styles.labelRetry,
};

interface TileProps {
  state: RitualState;
  house: number;
  onRetry(house: number): void;
}

function Tile({ state, house, onRetry }: TileProps) {
  const kind = tileKind(state, house);
  const card = state.cards[house];
  const faceUp = kind !== 'down' && kind !== 'turning';
  const key = `${card?._id}_${state.positions[house]?._id}`;
  const [flip, setFlip] = useState(false);

  // Plays the flip the first time this card shows its face; hiding the page drops it so it cannot restart.
  useLayoutEffect(() => {
    if (!faceUp) return;
    if (!turned.has(key)) {
      turned.add(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFlip(true);
    }
    return () => setFlip(false);
  }, [faceUp, key]);

  const label = kind === 'down' && state.focus === house ? 'ในใจคุณ' : TILE_LABEL[kind];
  const image = (
    <span className={`${styles.card} ${kind === 'turning' ? styles.turning : ''} ${faceUp ? styles.faceUp : ''}`}>
      <span className={styles.badge}>{house + 1}</span>
      {faceUp && card ? (
        <span
          className={styles.face}
          data-flip={flip ? '' : undefined}
          onAnimationEnd={() => setFlip(false)}
        >
          <CardFace card={card} radius={9} starSize={28} />
        </span>
      ) : (
        <span className={`${styles.face} ${kind === 'down' ? styles.down : ''}`}>
          <CardBack radius={9} />
        </span>
      )}
    </span>
  );
  const caption = (
    <>
      <span className={styles.name}>{HOUSE_SHORT[house]}</span>
      <span className={`${styles.label} ${label ? LABEL_STYLE[kind] : ''}`}>{label}</span>
    </>
  );

  if (kind === 'ready' || kind === 'read') {
    return (
      <Link href={`/houses/reading/${house + 1}`} prefetch={false} className={styles.tile}>
        {image}
        {caption}
      </Link>
    );
  }
  if (kind === 'failed') {
    return (
      <button type="button" className={styles.tile} onClick={() => onRetry(house)}>
        {image}
        {caption}
      </button>
    );
  }
  return (
    <div className={styles.tile}>
      {image}
      {caption}
    </div>
  );
}

/** The 12 houses, always in house order 1-12; only the ones that can do something are links or buttons. */
export default function HouseGrid({ state, onRetry }: { state: RitualState; onRetry(house: number): void }) {
  return (
    <ol className={styles.grid}>
      {Array.from({ length: HOUSE_COUNT }, (_, house) => (
        <li key={house} className={styles.item}>
          <Tile state={state} house={house} onRetry={onRetry} />
        </li>
      ))}
    </ol>
  );
}
