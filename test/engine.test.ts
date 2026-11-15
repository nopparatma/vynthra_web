import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRitual, newSnapshot, type RitualDeps, type RitualSnapshot } from '../lib/ritual/engine';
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
  snapshot: RitualSnapshot = newSnapshot({ cards, positions }),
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
const DEAL_ALL = 12 * 2500;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('newSnapshot', () => {
  it('starts at the beginning', () => {
    expect(newSnapshot({ cards, positions })).toEqual({
      cards,
      positions,
      placed: 0,
      revealed: 0,
      phase: 'dealing',
      readSet: [],
      selected: null,
    });
  });
});

describe('dealing', () => {
  it('lays a card every 2500 ms and moves to revealing', async () => {
    const { ritual, deps } = setup(undefined, { auto: false });
    ritual.start();
    expect(deps.setAwake).toHaveBeenCalledWith(true);
    expect(ritual.getState().placed).toBe(0);
    await tick(2499);
    expect(ritual.getState().placed).toBe(0);
    await tick(1);
    expect(ritual.getState().placed).toBe(1);
    await tick(30000);
    expect(ritual.getState().placed).toBe(12);
    expect(ritual.getState().phase).toBe('revealing');
    ritual.dispose();
  });

  it('saves the latest placed every time a card is laid', async () => {
    const { ritual, saves } = setup(undefined, { auto: false });
    ritual.start();
    await tick(DEAL_ALL);
    const placedSaves = saves.map((s) => s.placed);
    for (let n = 1; n <= 12; n++) expect(placedSaves).toContain(n);
    expect(saves.at(-1)?.placed).toBe(12);
    // never saved out of order
    expect([...placedSaves].sort((a, b) => a - b)).toEqual(placedSaves);
    ritual.dispose();
  });

  it('asks for all 12 readings once at start', () => {
    const { ritual, deps } = setup(undefined, { auto: false });
    ritual.start();
    ritual.start();
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);
    ritual.dispose();
  });
});

describe('revealing', () => {
  it('turns cards at least 1800 ms apart, then opens', async () => {
    const { ritual, deps } = setup();
    ritual.start();
    await tick(DEAL_ALL);
    expect(ritual.getState().revealed).toBe(1);
    await tick(1799);
    expect(ritual.getState().revealed).toBe(1);
    await tick(1);
    expect(ritual.getState().revealed).toBe(2);
    await tick(1800 * 10);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
    expect(deps.setAwake).toHaveBeenLastCalledWith(false);
    expect(ritual.getState().ready).toEqual(Array(12).fill(true));
    expect(ritual.reading(0)).toBe('reading 0');
  });

  it('waits on a reading that has not arrived', async () => {
    const { ritual, held, settle } = setup();
    held.add(2);
    ritual.start();
    await tick(DEAL_ALL + 60000);
    expect(ritual.getState().revealed).toBe(2);
    expect(ritual.getState().ready[2]).toBe(false);
    expect(ritual.reading(2)).toBeNull();
    await settle(2);
    expect(ritual.getState().revealed).toBe(3);
    await tick(1800 * 9);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
  });

  it('pauses on a failed reading and resumes', async () => {
    const { ritual, deps, failOnce, awake } = setup();
    failOnce.add(4);
    ritual.start();
    await tick(DEAL_ALL + 1800 * 4);
    const s = ritual.getState();
    expect(s.phase).toBe('paused');
    expect(s.revealed).toBe(4);
    expect(s.failed[4]).toBe(true);
    expect(awake.at(-1)).toBe(false);

    ritual.resume();
    expect(awake.at(-1)).toBe(true);
    await tick(0);
    expect(ritual.getState().failed[4]).toBe(false);
    // Flutter behaviour: the first card after resume shows as soon as its reading is in
    expect(ritual.getState().revealed).toBe(5);
    await tick(1800 * 8);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
    expect(vi.mocked(deps.fetchReading).mock.calls.filter(([i]) => i === 4)).toHaveLength(2);
  });

  it('resume twice in a row fetches the failed house once (Review Focus 3)', async () => {
    const { ritual, deps, failOnce, held, settle } = setup();
    failOnce.add(4);
    ritual.start();
    await tick(DEAL_ALL + 1800 * 4);
    expect(ritual.getState().phase).toBe('paused');

    held.add(4);
    vi.mocked(deps.fetchReading).mockClear();
    ritual.resume();
    ritual.resume();
    expect(vi.mocked(deps.fetchReading).mock.calls.map(([i]) => i)).toEqual([4]);
    await settle(4);
    await tick(1800 * 8);
    expect(ritual.getState().revealed).toBe(12);
    expect(vi.mocked(deps.fetchReading).mock.calls.map(([i]) => i)).toEqual([4]);
  });

  it('start() again while revealing keeps the 1800 ms pacing', async () => {
    const { ritual, deps } = setup();
    ritual.start();
    await tick(DEAL_ALL);
    expect(ritual.getState().revealed).toBe(1);
    const fetches = vi.mocked(deps.fetchReading).mock.calls.length;
    ritual.start();
    await tick(1);
    expect(ritual.getState().revealed).toBe(1);
    await tick(1798);
    expect(ritual.getState().revealed).toBe(1);
    await tick(1);
    expect(ritual.getState().revealed).toBe(2);
    expect(vi.mocked(deps.fetchReading).mock.calls.length).toBe(fetches);
    await tick(1800 * 10);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
  });

  it('start() again while dealing does not restart the deal timer', async () => {
    const { ritual } = setup(undefined, { auto: false });
    ritual.start();
    await tick(2000);
    ritual.start();
    await tick(500);
    expect(ritual.getState().placed).toBe(1);
    ritual.dispose();
  });

  it('resume() does nothing unless paused', async () => {
    const { ritual } = setup();
    ritual.start();
    await tick(2500);
    ritual.resume();
    expect(ritual.getState().phase).toBe('dealing');
    expect(ritual.getState().revealed).toBe(0);
    await tick(2500);
    expect(ritual.getState().placed).toBe(2);
    expect(ritual.getState().revealed).toBe(0);
    ritual.dispose();
  });

  it('a big jump of time reveals one card at a time up to 12 (Review Focus 1)', async () => {
    const { ritual } = setup();
    const seen: number[] = [];
    ritual.subscribe(() => {
      const r = ritual.getState().revealed;
      if (seen.at(-1) !== r) seen.push(r);
    });
    ritual.start();
    await tick(2500 * 5);
    await tick(120000);
    expect(ritual.getState().revealed).toBe(12);
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe('restore', () => {
  it('continues a restored ritual without going back', async () => {
    const cache = new Map<number, string>();
    for (let i = 0; i < 6; i++) cache.set(i, `cached ${i}`);
    const snap: RitualSnapshot = {
      ...newSnapshot({ cards, positions }),
      placed: 12,
      revealed: 6,
      phase: 'revealing',
    };
    const { ritual, network, deps } = setup(snap, { cache });
    const placedSeen: number[] = [];
    ritual.subscribe(() => placedSeen.push(ritual.getState().placed));
    ritual.start();
    expect(deps.setAwake).toHaveBeenCalledWith(true);
    await tick(0);
    expect(network.sort((a, b) => a - b)).toEqual([6, 7, 8, 9, 10, 11]);
    expect(ritual.reading(0)).toBe('cached 0');
    expect(ritual.getState().revealed).toBe(7);
    await tick(1800 * 5);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
    expect(placedSeen.every((p) => p === 12)).toBe(true);
  });

  it('start() on paused works like resume()', async () => {
    const snap: RitualSnapshot = {
      ...newSnapshot({ cards, positions }),
      placed: 12,
      revealed: 4,
      phase: 'paused',
    };
    const { ritual, deps } = setup(snap);
    ritual.start();
    expect(ritual.getState().phase).toBe('revealing');
    expect(deps.setAwake).toHaveBeenCalledWith(true);
    await tick(1800 * 8);
    expect(ritual.getState().revealed).toBe(12);
    expect(ritual.getState().phase).toBe('open');
  });

  it('start() on open brings back the readings and stays open', async () => {
    const snap: RitualSnapshot = {
      ...newSnapshot({ cards, positions }),
      placed: 12,
      revealed: 12,
      phase: 'open',
      readSet: [3],
      selected: 2,
    };
    const { ritual, deps, held, settle } = setup(snap);
    held.add(5);
    ritual.start();
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);
    await tick(0);
    expect(ritual.getState().phase).toBe('open');
    expect(ritual.reading(0)).toBe('reading 0');
    expect(ritual.reading(5)).toBeNull();
    await settle(5);
    expect(ritual.reading(5)).toBe('reading 5');
    expect(ritual.getState().ready).toEqual(Array(12).fill(true));
    await tick(60000);
    expect(ritual.getState().phase).toBe('open');
    expect(ritual.getState().selected).toBe(2);
    expect(ritual.getState().readSet).toEqual([3]);
    expect(deps.setAwake).not.toHaveBeenCalledWith(true);
  });

  it('a second start() on open retries a revealed house whose refetch failed, and only that one', async () => {
    const snap: RitualSnapshot = {
      ...newSnapshot({ cards, positions }),
      placed: 12,
      revealed: 12,
      phase: 'open',
    };
    const { ritual, deps, failOnce, network } = setup(snap);
    failOnce.add(4);
    ritual.start();
    await tick(0);
    expect(ritual.getState().failed[4]).toBe(true);
    expect(ritual.reading(4)).toBeNull();
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);

    ritual.start(); // the retry button on the reading page
    await tick(0);
    expect(deps.fetchReading).toHaveBeenCalledTimes(13);
    expect(network.filter((i) => i === 4)).toHaveLength(2);
    expect(ritual.getState().failed[4]).toBe(false);
    expect(ritual.reading(4)).toBe('reading 4');
    expect(ritual.getState().phase).toBe('open');
  });

  it('start() on open does not refetch a house still in flight', async () => {
    const snap: RitualSnapshot = { ...newSnapshot({ cards, positions }), placed: 12, revealed: 12, phase: 'open' };
    const { ritual, deps, held } = setup(snap);
    held.add(7);
    ritual.start();
    await tick(0);
    ritual.start();
    await tick(0);
    expect(deps.fetchReading).toHaveBeenCalledTimes(12);
  });
});

describe('tapCard and markRead', () => {
  it('tapCard only works when open and toggles', async () => {
    const { ritual, saves } = setup();
    ritual.start();
    await tick(DEAL_ALL);
    expect(ritual.getState().phase).toBe('revealing');
    ritual.tapCard(0);
    expect(ritual.getState().selected).toBeNull();
    await tick(1800 * 11);
    expect(ritual.getState().phase).toBe('open');
    ritual.tapCard(3);
    expect(ritual.getState().selected).toBe(3);
    expect(saves.at(-1)?.selected).toBe(3);
    ritual.tapCard(5);
    expect(ritual.getState().selected).toBe(5);
    ritual.tapCard(5);
    expect(ritual.getState().selected).toBeNull();
  });

  it('markRead is idempotent', () => {
    const { ritual, deps } = setup();
    ritual.markRead(2);
    const after = ritual.getState();
    const saveCount = vi.mocked(deps.save).mock.calls.length;
    ritual.markRead(2);
    expect(ritual.getState()).toBe(after);
    expect(ritual.getState().readSet).toEqual([2]);
    expect(vi.mocked(deps.save).mock.calls.length).toBe(saveCount);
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
    ritual.resume();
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
