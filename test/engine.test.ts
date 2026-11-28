import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRitual, isRevealed, newSnapshot, type RitualDeps, type RitualSnapshot } from '../lib/ritual/engine';
import { revealOrder } from '../lib/ritual/houses';
import { ReadingFailed } from '../lib/ritual/fetch-reading';
import type { Card, Position } from '../lib/types';

const cards: Card[] = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}` }));
const positions: Position[] = Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}`, seq: i + 1 }));

interface Deferred {
  resolve(text: string): void;
  reject(error: unknown): void;
}

/**
 * A fake fetchReading. In 'auto' mode every house resolves at once (unless held or failing);
 * otherwise each call waits until the test settles it. `cache` mimics fetchReadingWithRetry's
 * cache check: a hit resolves at once and is not counted as a network call.
 */
function setup(
  snapshot: RitualSnapshot = newSnapshot({ cards, positions }, null),
  opts: { auto?: boolean; cache?: Map<number, string> } = {},
) {
  const auto = opts.auto ?? true;
  const cache = opts.cache ?? new Map<number, string>();
  const pending = new Map<number, Deferred[]>();
  const network: number[] = [];
  const held = new Set<number>();
  const failOnce = new Set<number>();
  const awake: boolean[] = [];
  const saves: RitualSnapshot[] = [];

  const deps: RitualDeps = {
    fetchReading: vi.fn((i: number) => {
      const hit = cache.get(i);
      if (hit) return Promise.resolve(hit);
      network.push(i);
      if (failOnce.has(i)) {
        failOnce.delete(i);
        return Promise.reject(new ReadingFailed());
      }
      if (auto && !held.has(i)) return Promise.resolve(`reading ${i}`);
      return new Promise<string>((resolve, reject) => {
        const list = pending.get(i) ?? [];
        list.push({ resolve, reject });
        pending.set(i, list);
      });
    }),
    sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    now: () => Date.now(),
    setAwake: vi.fn((on: boolean) => {
      awake.push(on);
    }),
    save: vi.fn((s: RitualSnapshot) => {
      saves.push(s);
    }),
  };

  const ritual = createRitual(snapshot, deps);
  const settle = async (i: number, text = `reading ${i}`) => {
    const list = pending.get(i) ?? [];
    pending.delete(i);
    for (const d of list) d.resolve(text);
    await vi.advanceTimersByTimeAsync(0);
  };
  const fail = async (i: number) => {
    const list = pending.get(i) ?? [];
    pending.delete(i);
    for (const d of list) d.reject(new ReadingFailed());
    await vi.advanceTimersByTimeAsync(0);
  };
  return { ritual, deps, network, held, failOnce, awake, saves, settle, fail, pending };
}

const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const ALL = Array.from({ length: 12 }, (_, i) => i);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('revealOrder', () => {
  it('is house order without a focus', () => {
    expect(revealOrder(null)).toEqual(ALL);
  });
  it('puts the focus first and keeps the rest in order', () => {
    expect(revealOrder(6)).toEqual([6, 0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
  });
});

describe('newSnapshot', () => {
  it('starts face down with the order for the focus', () => {
    expect(newSnapshot({ cards, positions }, 6)).toEqual({
      cards,
      positions,
      focus: 6,
      order: [6, 0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11],
      revealed: 0,
      phase: 'revealing',
      readSet: [],
    });
  });
});

describe('isRevealed', () => {
  it('follows the order, not the house number', () => {
    const s = { order: revealOrder(6), revealed: 2 };
    expect(isRevealed(s, 6)).toBe(true);
    expect(isRevealed(s, 0)).toBe(true);
    expect(isRevealed(s, 1)).toBe(false);
  });
});

describe('revealing', () => {
  it('turns the first card at once and one more every REVEAL_STEP_MS without waiting for readings', async () => {
    const { ritual } = setup(undefined, { auto: false });
    ritual.start();
    expect(ritual.getState().revealed).toBe(1);
    await tick(2499);
    expect(ritual.getState().revealed).toBe(1);
    await tick(1);
    expect(ritual.getState().revealed).toBe(2);
    expect(ritual.getState().phase).toBe('revealing');
    await tick(2500 * 10);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
    ritual.dispose();
  });

  it('opens the chosen house first', () => {
    const { ritual } = setup(newSnapshot({ cards, positions }, 6), { auto: false });
    ritual.start();
    const s = ritual.getState();
    expect(isRevealed(s, 6)).toBe(true);
    expect(isRevealed(s, 0)).toBe(false);
    ritual.dispose();
  });

  it('asks for all 12 readings at start', () => {
    const { ritual, deps, network } = setup(undefined, { auto: false });
    ritual.start();
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);
    expect([...network].sort((a, b) => a - b)).toEqual(ALL);
    ritual.dispose();
  });

  it('a failed house does not stop the others', async () => {
    const { ritual, failOnce } = setup();
    failOnce.add(2);
    ritual.start();
    await tick(0);
    const s = ritual.getState();
    expect(s.failed[2]).toBe(true);
    expect(s.ready.filter(Boolean)).toHaveLength(11);
    expect(s.ready[2]).toBe(false);
    await tick(2500 * 11);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
    expect(ritual.reading(3)).toBe('reading 3');
    ritual.dispose();
  });

  it('retry asks again only for the failed house', async () => {
    const { ritual, failOnce, network } = setup();
    failOnce.add(2);
    ritual.start();
    await tick(0);
    expect(network.filter((i) => i === 2)).toHaveLength(1);
    ritual.retry(3); // not failed: nothing happens
    expect(network.filter((i) => i === 3)).toHaveLength(1);
    ritual.retry(2);
    await tick(0);
    expect(network.filter((i) => i === 2)).toHaveLength(2);
    expect(ritual.getState().failed[2]).toBe(false);
    expect(ritual.getState().ready[2]).toBe(true);
    ritual.retry(2); // ready now: nothing happens
    expect(network.filter((i) => i === 2)).toHaveLength(2);
    ritual.dispose();
  });

  it('a second start does not speed up the reveal', async () => {
    const { ritual, deps } = setup(undefined, { auto: false });
    ritual.start();
    await tick(1000);
    ritual.start();
    await tick(1500);
    expect(ritual.getState().revealed).toBe(2);
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);
    ritual.dispose();
  });

  it('a later start() does not ask again for a failed house', async () => {
    const { ritual, failOnce, network } = setup();
    failOnce.add(2);
    ritual.start();
    await tick(0);
    ritual.start();
    await tick(0);
    expect(network.filter((i) => i === 2)).toHaveLength(1);
    ritual.dispose();
  });
});

describe('restore', () => {
  it('restores mid-reveal and carries on', async () => {
    const snap = { ...newSnapshot({ cards, positions }, 6), revealed: 5 };
    const { ritual } = setup(snap, { auto: false });
    ritual.start();
    expect(ritual.getState().revealed).toBe(5);
    expect(ritual.getState().order).toEqual(snap.order);
    await tick(2500);
    expect(ritual.getState().revealed).toBe(6);
    await tick(2500 * 6);
    expect(ritual.getState().phase).toBe('open');
    ritual.dispose();
  });

  it('restored open ritual refetches every reading', async () => {
    const snap: RitualSnapshot = { ...newSnapshot({ cards, positions }, null), revealed: 12, phase: 'open' };
    const { ritual, deps } = setup(snap);
    ritual.start();
    await tick(0);
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);
    expect(ritual.getState().phase).toBe('open');
    expect(ritual.getState().ready.every(Boolean)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    ritual.dispose();
  });

  it('readings come back from the cache without touching the network', async () => {
    const snap: RitualSnapshot = { ...newSnapshot({ cards, positions }, null), revealed: 12, phase: 'open' };
    const cache = new Map(ALL.map((i) => [i, `cached ${i}`] as const));
    const { ritual, network } = setup(snap, { cache });
    ritual.start();
    await tick(0);
    expect(network).toEqual([]);
    expect(ritual.reading(4)).toBe('cached 4');
    ritual.dispose();
  });
});

describe('persistence and wake lock', () => {
  it('saves the snapshot on each change', async () => {
    const { ritual, saves } = setup(newSnapshot({ cards, positions }, 6), { auto: false });
    ritual.start();
    await tick(2500 * 11);
    expect(saves.map((s) => s.revealed)).toEqual([...Array.from({ length: 12 }, (_, i) => i + 1), 12]); // the last is phase -> open
    expect(saves.at(-1)?.phase).toBe('open');
    expect(saves.at(-1)?.order).toEqual(revealOrder(6));
    expect(saves.at(-1)).not.toHaveProperty('ready');
    ritual.markRead(5);
    ritual.markRead(5);
    expect(saves.at(-1)?.readSet).toEqual([5]);
    ritual.dispose();
  });

  it('keeps the wake lock until readings settle', async () => {
    const { ritual, awake, settle, fail } = setup(undefined, { auto: false });
    ritual.start();
    expect(awake).toEqual([true]);
    await tick(2500 * 11);
    expect(ritual.getState().phase).toBe('open');
    expect(awake).toEqual([true]); // revealed, but readings still on their way
    for (let i = 0; i < 11; i++) await settle(i);
    expect(awake).toEqual([true]);
    await fail(11);
    expect(awake).toEqual([true, false]);
    ritual.dispose();
  });

  it('releases the wake lock only once for a ritual that settles before it opens', async () => {
    const { ritual, awake } = setup();
    ritual.start();
    await tick(0);
    expect(awake).toEqual([true]); // still revealing
    await tick(2500 * 11);
    expect(awake).toEqual([true, false]);
    ritual.dispose();
    expect(awake).toEqual([true, false]);
  });

  it('asks for the wake lock again when a retry is under way', async () => {
    const { ritual, awake, failOnce } = setup();
    failOnce.add(1);
    ritual.start();
    await tick(2500 * 11);
    expect(awake).toEqual([true, false]);
    ritual.retry(1);
    expect(awake).toEqual([true, false, true]);
    await tick(0);
    expect(awake).toEqual([true, false, true, false]);
    ritual.dispose();
  });
});

describe('markRead', () => {
  it('is idempotent and sorted', () => {
    const { ritual } = setup(undefined, { auto: false });
    ritual.markRead(4);
    ritual.markRead(2);
    ritual.markRead(4);
    expect(ritual.getState().readSet).toEqual([2, 4]);
    ritual.dispose();
  });
});

describe('getState and subscribe', () => {
  it('returns the same object until something changes', async () => {
    const { ritual } = setup(undefined, { auto: false });
    const a = ritual.getState();
    expect(ritual.getState()).toBe(a);
    ritual.start();
    await tick(2500);
    const b = ritual.getState();
    expect(b).not.toBe(a);
    expect(ritual.getState()).toBe(b);
    ritual.dispose();
  });

  it('unsubscribe stops notifications', async () => {
    const { ritual } = setup(undefined, { auto: false });
    const fn = vi.fn();
    const off = ritual.subscribe(fn);
    ritual.start();
    await tick(2500);
    const n = fn.mock.calls.length;
    expect(n).toBeGreaterThan(0);
    off();
    await tick(2500);
    expect(fn.mock.calls.length).toBe(n);
    ritual.dispose();
  });
});

describe('dispose', () => {
  it('stops every timer and state change', async () => {
    const { ritual, deps, settle, pending } = setup(undefined, { auto: false });
    ritual.start();
    await tick(2500 * 3);
    ritual.dispose();
    expect(deps.setAwake).toHaveBeenLastCalledWith(false);
    const frozen = ritual.getState();
    const saveCount = vi.mocked(deps.save).mock.calls.length;
    const fn = vi.fn();
    ritual.subscribe(fn);
    for (const i of [...pending.keys()]) await settle(i);
    await tick(120000);
    expect(vi.getTimerCount()).toBe(0);
    expect(ritual.getState()).toBe(frozen);
    expect(ritual.reading(0)).toBeNull();
    expect(fn).not.toHaveBeenCalled();
    expect(vi.mocked(deps.save).mock.calls.length).toBe(saveCount);
    ritual.start();
    ritual.retry(0);
    await tick(10000);
    expect(ritual.getState()).toBe(frozen);
  });

  it('passes an isCancelled that turns true on dispose', () => {
    const { ritual, deps } = setup(undefined, { auto: false });
    ritual.start();
    const isCancelled = vi.mocked(deps.fetchReading).mock.calls[0][1];
    expect(isCancelled()).toBe(false);
    ritual.dispose();
    expect(isCancelled()).toBe(true);
  });
});
