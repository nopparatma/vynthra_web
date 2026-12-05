import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../lib/api';
import { drawReading } from '../lib/ritual/draw';
import { fetchReadingWithRetry, ReadingFailed } from '../lib/ritual/fetch-reading';
import { HOUSE_ABOUT, HOUSE_SHORT, parseHouseNumber, readingHouseFromPath, TOPICS } from '../lib/ritual/houses';
import { safeStore, type KeyValueStore } from '../lib/ritual/storage';
import type { Card, Position } from '../lib/types';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const makeCards = (n: number): Card[] => Array.from({ length: n }, (_, i) => ({ _id: `c${i}` }));
const makePositions = (n: number): Position[] =>
  Array.from({ length: n }, (_, i) => ({ _id: `p${i}`, seq: n - i }));

describe('houses', () => {
  it('has 12 entries each', () => {
    expect(HOUSE_SHORT).toHaveLength(12);
    expect(HOUSE_ABOUT).toHaveLength(12);
  });
  it('uses the redesign names for houses 7 and 12', () => {
    expect(HOUSE_SHORT[6]).toBe('ความรัก');
    expect(HOUSE_SHORT[11]).toBe('ภาพรวม');
  });
  it('maps each topic chip to its house', () => {
    expect(TOPICS.map((t) => [t.label, t.house])).toEqual([
      ['ความรัก', 6], ['การเงิน', 1], ['การงาน', 9], ['สุขภาพ', 7], ['ครอบครัว', 3], ['ภาพรวม', 11],
    ]);
  });
  it('parseHouseNumber', () => {
    expect(parseHouseNumber('1')).toBe(0);
    expect(parseHouseNumber('12')).toBe(11);
    for (const bad of ['0', '13', 'abc', '1.5', '']) expect(parseHouseNumber(bad)).toBeNull();
  });

  it('readingHouseFromPath', () => {
    expect(readingHouseFromPath('/houses/reading/1')).toEqual({ onRoute: true, index: 0 });
    expect(readingHouseFromPath('/houses/reading/12/')).toEqual({ onRoute: true, index: 11 });
    for (const bad of ['/houses/reading/13', '/houses/reading/abc', '/houses/reading/%25%25drp:n:8cf%25%25']) {
      expect(readingHouseFromPath(bad)).toEqual({ onRoute: true, index: null });
    }
    for (const off of ['/houses/spread', '/houses/reading', '/', '/houses/reading/3/extra']) {
      expect(readingHouseFromPath(off)).toEqual({ onRoute: false, index: null });
    }
  });
});

describe('drawReading', () => {
  it('draws 12 unique cards and positions ordered by seq', () => {
    const r = drawReading(makeCards(30), makePositions(14), seeded(7));
    expect(r.cards).toHaveLength(12);
    expect(new Set(r.cards.map((c) => c._id)).size).toBe(12);
    expect(r.positions.map((p) => p.seq)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it('puts positions without seq last', () => {
    const ps = [...makePositions(12).slice(0, 11), { _id: 'x' }, { _id: 'y', seq: 99 }];
    const r = drawReading(makeCards(12), ps, seeded(1));
    expect(r.positions.map((p) => p._id)).not.toContain('x');
    expect(r.positions[11]._id).toBe('y');
  });
  it('throws with too few cards or positions', () => {
    expect(() => drawReading(makeCards(11), makePositions(12))).toThrow();
    expect(() => drawReading(makeCards(12), makePositions(11))).toThrow();
  });
});

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    get: (k) => data[k] ?? null,
    set: (k, v) => {
      data[k] = v;
    },
    remove: (k) => {
      delete data[k];
    },
  };
}

function setup(post: ReturnType<typeof vi.fn>, cache: KeyValueStore = memoryStore(), cancelled = () => false) {
  const sleeps: number[] = [];
  const deps = {
    post: post as never,
    cache,
    sleep: async (ms: number) => {
      sleeps.push(ms);
    },
    isCancelled: cancelled,
  };
  return { deps, sleeps };
}
const err = (code = 'http_500') => new ApiError(code, 'x');

describe('fetchReadingWithRetry', () => {
  it('returns the cache without posting', async () => {
    const post = vi.fn();
    const { deps } = setup(post, memoryStore({ c1_p1: '<p>cached</p>' }));
    expect(await fetchReadingWithRetry('c1', 'p1', deps)).toBe('<p>cached</p>');
    expect(post).not.toHaveBeenCalled();
  });
  it('retries ordinary errors at 4s then 8s and caches', async () => {
    const post = vi.fn().mockRejectedValueOnce(err()).mockRejectedValueOnce(err()).mockResolvedValue('<p>ok</p>');
    const cache = memoryStore();
    const { deps, sleeps } = setup(post, cache);
    expect(await fetchReadingWithRetry('c1', 'p1', deps)).toBe('<p>ok</p>');
    expect(sleeps).toEqual([4000, 8000]);
    expect(cache.data.c1_p1).toBe('<p>ok</p>');
  });
  it('fails after 3 ordinary errors', async () => {
    const post = vi.fn().mockRejectedValue(err());
    const { deps } = setup(post);
    await expect(fetchReadingWithRetry('c1', 'p1', deps)).rejects.toBeInstanceOf(ReadingFailed);
    expect(post).toHaveBeenCalledTimes(3);
  });
  it('waits 15s for each of 5 rate_limited responses', async () => {
    const post = vi.fn();
    for (let i = 0; i < 5; i++) post.mockRejectedValueOnce(err('rate_limited'));
    post.mockResolvedValue('<p>ok</p>');
    const { deps, sleeps } = setup(post);
    await fetchReadingWithRetry('c1', 'p1', deps);
    expect(sleeps).toEqual([15000, 15000, 15000, 15000, 15000]);
  });
  it('treats the 6th rate_limited as an ordinary error', async () => {
    const post = vi.fn().mockRejectedValue(err('rate_limited'));
    const { deps, sleeps } = setup(post);
    await expect(fetchReadingWithRetry('c1', 'p1', deps)).rejects.toBeInstanceOf(ReadingFailed);
    expect(sleeps).toEqual([15000, 15000, 15000, 15000, 15000, 4000, 8000]);
    expect(post).toHaveBeenCalledTimes(8);
  });
  it('caches a real reading object but never a sample one', async () => {
    const real = memoryStore();
    await fetchReadingWithRetry('c1', 'p1', setup(vi.fn().mockResolvedValue({ html: '<p>r</p>', mock: false }), real).deps);
    expect(real.data).toEqual({ c1_p1: '<p>r</p>' });
    const sample = memoryStore();
    const html = await fetchReadingWithRetry('c1', 'p1', setup(vi.fn().mockResolvedValue({ html: '<p>s</p>', mock: true }), sample).deps);
    expect(html).toBe('<p>s</p>');
    expect(sample.data).toEqual({});
  });

  it('stops when cancelled', async () => {
    const post = vi.fn().mockRejectedValue(err());
    let calls = 0;
    const { deps } = setup(post, memoryStore(), () => calls++ >= 1);
    await expect(fetchReadingWithRetry('c1', 'p1', deps)).rejects.toBeInstanceOf(ReadingFailed);
    expect(post).toHaveBeenCalledTimes(1);
  });
  it('still returns the reading when storage throws on get and set', async () => {
    const boom = () => {
      throw new Error('denied');
    };
    const cache = safeStore(() => ({ getItem: boom, setItem: boom, removeItem: boom }) as unknown as Storage);
    const post = vi.fn().mockResolvedValue('<p>ok</p>');
    const { deps } = setup(post, cache);
    expect(await fetchReadingWithRetry('c1', 'p1', deps)).toBe('<p>ok</p>');
  });
  it('safeStore survives the storage accessor itself throwing', () => {
    const s = safeStore(() => {
      throw new Error('blocked');
    });
    expect(s.get('a')).toBeNull();
    expect(() => s.set('a', 'b')).not.toThrow();
    expect(() => s.remove('a')).not.toThrow();
  });
});
