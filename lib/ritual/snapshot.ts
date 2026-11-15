import { HOUSE_COUNT } from './constants';
import type { Phase, RitualSnapshot } from './engine';

export const RITUAL_KEY = 'vynthra.houses';

const PHASES: Phase[] = ['dealing', 'revealing', 'paused', 'open'];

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
  if (!isCount(s.placed) || !isCount(s.revealed) || s.revealed > s.placed) return null;
  if (!PHASES.includes(s.phase as Phase)) return null;
  if (!Array.isArray(s.readSet) || !s.readSet.every((i) => isCount(i) && i < HOUSE_COUNT)) return null;
  const selected = s.selected ?? null;
  if (selected !== null && !(isCount(selected) && selected < HOUSE_COUNT)) return null;
  return {
    cards: s.cards!,
    positions: s.positions!,
    placed: s.placed,
    revealed: s.revealed,
    phase: s.phase as Phase,
    readSet: s.readSet,
    selected,
  };
}
