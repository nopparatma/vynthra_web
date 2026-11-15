import type { Card, Position } from '../types';
import { HOUSE_COUNT } from './constants';

export function drawReading(
  cards: Card[],
  positions: Position[],
  random: () => number = Math.random,
): { cards: Card[]; positions: Position[] } {
  if (cards.length < HOUSE_COUNT) throw new Error(`Need at least ${HOUSE_COUNT} cards`);
  if (positions.length < HOUSE_COUNT) throw new Error(`Need at least ${HOUSE_COUNT} positions`);

  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const ordered = [...positions].sort(
    (a, b) => (a.seq ?? Number.POSITIVE_INFINITY) - (b.seq ?? Number.POSITIVE_INFINITY),
  );
  return { cards: deck.slice(0, HOUSE_COUNT), positions: ordered.slice(0, HOUSE_COUNT) };
}
