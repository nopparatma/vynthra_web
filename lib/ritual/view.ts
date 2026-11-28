import { HOUSE_COUNT } from './constants';
import { isRevealed, type RitualState } from './engine';
import { HOUSE_SHORT } from './houses';

export type TileKind = 'down' | 'turning' | 'waiting' | 'ready' | 'read' | 'failed';

export const TILE_LABEL: Record<TileKind, string> = {
  down: '',
  turning: 'กำลังเปิด',
  waiting: 'กำลังอ่าน',
  ready: 'แตะอ่าน',
  read: 'อ่านแล้ว',
  failed: 'ลองอีกครั้ง',
};

export function tileKind(s: RitualState, i: number): TileKind {
  if (!isRevealed(s, i)) {
    return s.phase === 'revealing' && s.order[s.revealed] === i ? 'turning' : 'down';
  }
  if (s.failed[i]) return 'failed';
  if (s.ready[i]) return s.readSet.includes(i) ? 'read' : 'ready';
  return 'waiting';
}

export interface SpreadStatus {
  title: string;
  detail: string;
  progress: number;
  /** The house turned over most recently; null before the first, or when every reading is ready. */
  latest: number | null;
  allFailed: boolean;
}

export function spreadStatus(s: RitualState): SpreadStatus {
  const readyCount = s.ready.filter(Boolean).length;
  const allFailed = s.failed.every(Boolean);
  const latest = readyCount === HOUSE_COUNT || s.revealed === 0 ? null : (s.order[s.revealed - 1] ?? null);

  if (allFailed) {
    return { title: 'เชื่อมต่อไม่สำเร็จ', detail: '', progress: 0, latest, allFailed };
  }
  if (s.phase === 'revealing' && s.revealed < HOUSE_COUNT) {
    const house = s.order[s.revealed];
    return {
      title: `กำลังเปิดเรือนที่ ${house + 1} ${HOUSE_SHORT[house]}`,
      detail: `เปิดแล้ว ${s.revealed} จาก ${HOUSE_COUNT} ใบ เหลืออีก ${HOUSE_COUNT - s.revealed} ใบ`,
      progress: s.revealed / HOUSE_COUNT,
      latest,
      allFailed,
    };
  }
  if (readyCount < HOUSE_COUNT) {
    return {
      title: 'กำลังอ่านไพ่ของคุณ',
      detail: `พร้อมอ่านแล้ว ${readyCount} จาก ${HOUSE_COUNT} เรือน`,
      progress: readyCount / HOUSE_COUNT,
      latest,
      allFailed,
    };
  }
  return { title: 'ไพ่ของคุณพร้อมครบ 12 เรือนแล้ว', detail: '', progress: 1, latest, allFailed };
}

/** The house after i in reveal order: readable now, still turning, or none (i was the last). */
export function nextHouse(
  s: RitualState,
  i: number,
): { kind: 'house'; index: number } | { kind: 'turning' } | { kind: 'end' } {
  const at = s.order.indexOf(i);
  if (at < 0 || at === s.order.length - 1) return { kind: 'end' };
  const next = s.order[at + 1];
  return isRevealed(s, next) ? { kind: 'house', index: next } : { kind: 'turning' };
}

export function readCount(s: RitualState): number {
  return s.readSet.length;
}
