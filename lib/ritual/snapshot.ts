import { HOUSE_COUNT } from './constants';
import type { Phase, RitualSnapshot } from './engine';

export const RITUAL_KEY = 'vynthra.houses';

const PHASES: Phase[] = ['revealing', 'open'];

const isCount = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= HOUSE_COUNT;

const hasIds = (list: unknown): boolean =>
  Array.isArray(list) &&
  list.length === HOUSE_COUNT &&
  list.every((x) => typeof x === 'object' && x !== null && typeof (x as { _id?: unknown })._id === 'string');

/** The stored ritual, or null when it is missing or not something the engine can carry on from. */
export function parseSnapshot(raw: string | null): RitualSnapshot | null {
  if (!raw) return null;
  let s: Partial<RitualSnapshot>;
  try {
    s = JSON.parse(raw) as Partial<RitualSnapshot>;
  } catch {
    return null;
  }
  if (typeof s !== 'object' || s === null) return null;
  if (!hasIds(s.cards) || !hasIds(s.positions)) return null;
  if (!isCount(s.revealed) || !PHASES.includes(s.phase as Phase)) return null;
  if (s.phase === 'open' && s.revealed !== HOUSE_COUNT) return null;
  const focus = s.focus;
  if (focus !== null && !(isCount(focus) && focus < HOUSE_COUNT)) return null;
  const order = s.order;
  if (!Array.isArray(order) || order.length !== HOUSE_COUNT) return null;
  if (!order.every((i) => isCount(i) && i < HOUSE_COUNT) || new Set(order).size !== HOUSE_COUNT) return null;
  if (!Array.isArray(s.readSet) || !s.readSet.every((i) => isCount(i) && i < HOUSE_COUNT)) return null;
  return {
    cards: s.cards!,
    positions: s.positions!,
    focus,
    order,
    revealed: s.revealed,
    phase: s.phase as Phase,
    readSet: s.readSet,
  };
}
