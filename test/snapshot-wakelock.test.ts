import { afterEach, describe, expect, it, vi } from 'vitest';
import { newSnapshot } from '../lib/ritual/engine';
import { parseSnapshot } from '../lib/ritual/snapshot';
import { setWakeLock } from '../lib/wake-lock';

const cards = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}` }));
const positions = Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}`, seq: i + 1 }));

describe('parseSnapshot', () => {
  it('round-trips a saved snapshot', () => {
    const s = { ...newSnapshot({ cards, positions }, 6), revealed: 3, readSet: [0, 2] };
    expect(parseSnapshot(JSON.stringify(s))).toEqual(s);
    const open = { ...newSnapshot({ cards, positions }, null), revealed: 12, phase: 'open' as const };
    expect(parseSnapshot(JSON.stringify(open))).toEqual(open);
  });
  it('rejects missing, broken or inconsistent data', () => {
    const ok = newSnapshot({ cards, positions }, 6);
    const oldFormat: Partial<typeof ok> = { ...ok };
    delete oldFormat.order;
    for (const raw of [
      null,
      '',
      '{',
      'null',
      '42',
      JSON.stringify({ ...ok, cards: cards.slice(0, 11) }),
      JSON.stringify({ ...ok, positions: [...positions.slice(0, 11), { name: 'x' }] }),
      JSON.stringify({ ...ok, revealed: 13 }),
      JSON.stringify({ ...ok, phase: 'done' }),
      JSON.stringify({ ...ok, phase: 'dealing' }),
      JSON.stringify({ ...ok, phase: 'paused' }),
      JSON.stringify({ ...ok, phase: 'open', revealed: 5 }),
      JSON.stringify({ ...ok, readSet: [12] }),
      JSON.stringify({ ...ok, focus: 12 }),
      JSON.stringify({ ...ok, focus: -1 }),
      JSON.stringify({ ...ok, focus: '6' }),
      JSON.stringify(oldFormat),
      JSON.stringify({ ...ok, order: ok.order.slice(0, 11) }),
      JSON.stringify({ ...ok, order: [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }),
      JSON.stringify({ ...ok, order: [...ok.order.slice(0, 11), 12] }),
      JSON.stringify({ cards, positions, placed: 12, revealed: 3, phase: 'revealing', readSet: [], selected: null }),
    ]) {
      expect(parseSnapshot(raw)).toBeNull();
    }
  });
});

describe('setWakeLock', () => {
  afterEach(() => {
    setWakeLock(false);
    Reflect.deleteProperty(navigator, 'wakeLock');
  });

  function fakeLock() {
    const sentinels: { released: boolean; release: () => Promise<void> }[] = [];
    const request = vi.fn(async () => {
      const s = {
        released: false,
        release: vi.fn(async () => {
          s.released = true;
        }),
      };
      sentinels.push(s);
      return s;
    });
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    return { request, sentinels };
  }

  it('does nothing without the API', () => {
    expect(() => setWakeLock(true)).not.toThrow();
  });

  it('requests, releases, and asks again when the page comes back', async () => {
    const { request, sentinels } = fakeLock();
    setWakeLock(true);
    await vi.waitFor(() => expect(sentinels).toHaveLength(1));
    sentinels[0].released = true; // the browser drops it when hidden
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    setWakeLock(false);
    await vi.waitFor(() => expect(sentinels[1].released).toBe(true));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('releases a lock that arrives after it was switched off', async () => {
    const { sentinels } = fakeLock();
    setWakeLock(true);
    setWakeLock(false);
    await vi.waitFor(() => expect(sentinels[0]?.released).toBe(true));
  });

  it('swallows a refused request', async () => {
    const request = vi.fn(async () => {
      throw new Error('NotAllowedError');
    });
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    setWakeLock(true);
    await vi.waitFor(() => expect(request).toHaveBeenCalled());
  });
});
