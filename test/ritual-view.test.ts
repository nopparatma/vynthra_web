import { describe, expect, it } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { revealOrder } from '../lib/ritual/houses';
import { nextHouse, readCount, spreadStatus, tileKind, TILE_LABEL } from '../lib/ritual/view';

function state(over: Partial<RitualState> = {}): RitualState {
  return {
    cards: [],
    positions: [],
    focus: null,
    order: revealOrder(null),
    revealed: 0,
    phase: 'revealing',
    readSet: [],
    ready: Array<boolean>(12).fill(false),
    failed: Array<boolean>(12).fill(false),
    ...over,
  };
}
const flags = (on: number[]) => Array.from({ length: 12 }, (_, i) => on.includes(i));
const all = Array.from({ length: 12 }, (_, i) => i);

describe('tileKind', () => {
  it('down before reveal, turning for the next one in order while revealing', () => {
    const s = state({ revealed: 3 });
    expect(tileKind(s, 5)).toBe('down');
    expect(tileKind(s, 3)).toBe('turning');
  });

  it('is never turning once the ritual is open', () => {
    expect(tileKind(state({ phase: 'open', revealed: 12 }), 0)).toBe('waiting');
  });

  it('a focus house that is not yet face up is down', () => {
    const s = state({ focus: 6, order: revealOrder(6), revealed: 0 });
    expect(tileKind(s, 6)).toBe('turning');
    expect(tileKind(s, 0)).toBe('down');
    expect(tileKind(state({ focus: 6, order: revealOrder(6), revealed: 3 }), 11)).toBe('down');
  });

  it('face up: waiting, ready, read, failed', () => {
    const base = { revealed: 5 };
    expect(tileKind(state(base), 0)).toBe('waiting');
    expect(tileKind(state({ ...base, ready: flags([0]) }), 0)).toBe('ready');
    expect(tileKind(state({ ...base, ready: flags([0]), readSet: [0] }), 0)).toBe('read');
    expect(tileKind(state({ ...base, failed: flags([0]) }), 0)).toBe('failed');
  });

  it('priority failed > read > ready > waiting', () => {
    const s = state({ revealed: 5, ready: flags([0]), failed: flags([0]), readSet: [0] });
    expect(tileKind(s, 0)).toBe('failed');
    expect(tileKind(state({ revealed: 5, readSet: [0] }), 0)).toBe('waiting');
  });

  it('labels', () => {
    expect(TILE_LABEL).toEqual({
      down: '',
      turning: 'กำลังเปิด',
      waiting: 'กำลังอ่าน',
      ready: 'แตะอ่าน',
      read: 'อ่านแล้ว',
      failed: 'ลองอีกครั้ง',
    });
  });
});

describe('spreadStatus', () => {
  it('revealing', () => {
    const s = spreadStatus(state({ focus: 6, order: revealOrder(6), revealed: 4 }));
    // order[4] = 3 -> house 4
    expect(s.title).toBe('กำลังเปิดเรือนที่ 4 ญาติมิตร');
    expect(s.detail).toBe('เปิดแล้ว 4 จาก 12 ใบ เหลืออีก 8 ใบ');
    expect(s.progress).toBeCloseTo(4 / 12);
    expect(s.latest).toBe(2); // order[3]
    expect(s.allFailed).toBe(false);
  });

  it('revealing with nothing face up yet has no latest', () => {
    const s = spreadStatus(state({ revealed: 0 }));
    expect(s.latest).toBeNull();
    expect(s.title).toBe('กำลังเปิดเรือนที่ 1 วาสนา');
  });

  it('open, not all ready', () => {
    const s = spreadStatus(state({ phase: 'open', revealed: 12, ready: flags([0, 1, 2]) }));
    expect(s.title).toBe('กำลังอ่านไพ่ของคุณ');
    expect(s.detail).toBe('พร้อมอ่านแล้ว 3 จาก 12 เรือน');
    expect(s.progress).toBeCloseTo(3 / 12);
    expect(s.latest).toBe(11);
  });

  it('open, all ready', () => {
    const s = spreadStatus(state({ phase: 'open', revealed: 12, ready: flags(all) }));
    expect(s.title).toBe('ไพ่ของคุณพร้อมครบ 12 เรือนแล้ว');
    expect(s.detail).toBe('');
    expect(s.progress).toBe(1);
    expect(s.latest).toBeNull();
  });

  it('all failed', () => {
    const s = spreadStatus(state({ phase: 'open', revealed: 12, failed: flags(all) }));
    expect(s.title).toBe('เชื่อมต่อไม่สำเร็จ');
    expect(s.allFailed).toBe(true);
  });

  it('some failed is not allFailed', () => {
    const s = spreadStatus(state({ phase: 'open', revealed: 12, failed: flags([0, 1]) }));
    expect(s.allFailed).toBe(false);
  });
});

describe('nextHouse', () => {
  const focus = state({ focus: 6, order: revealOrder(6), revealed: 12, phase: 'open' });

  it('follows the reveal order', () => {
    expect(nextHouse(focus, 6)).toEqual({ kind: 'house', index: 0 });
    expect(nextHouse(focus, 5)).toEqual({ kind: 'house', index: 7 });
  });

  it('ends after the last one in order', () => {
    expect(nextHouse(focus, 11)).toEqual({ kind: 'end' });
    expect(nextHouse(state({ order: revealOrder(null), revealed: 12 }), 11)).toEqual({ kind: 'end' });
  });

  it('is turning when the next one is still face down', () => {
    expect(nextHouse(state({ revealed: 3 }), 2)).toEqual({ kind: 'turning' });
    expect(nextHouse(state({ revealed: 4 }), 2)).toEqual({ kind: 'house', index: 3 });
  });
});

describe('readCount', () => {
  it('counts houses marked read', () => {
    expect(readCount(state())).toBe(0);
    expect(readCount(state({ readSet: [1, 4, 7] }))).toBe(3);
  });
});
