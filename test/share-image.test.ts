import { describe, expect, it } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { revealOrder } from '../lib/ritual/houses';
import { FALLBACK_QUOTE, overviewSpec, sameOriginCardUrl, singleSpec, wrapThai } from '../lib/share-image';

describe('sameOriginCardUrl', () => {
  it('maps the card bucket to the same-origin path', () => {
    expect(sameOriginCardUrl('https://vynthra.s3.ap-southeast-2.amazonaws.com/cards/a.png')).toBe('/card-img/cards/a.png');
  });
  it('keeps nothing but the path', () => {
    expect(sameOriginCardUrl('https://vynthra.s3.ap-southeast-2.amazonaws.com/cards/a.png?x=1#y')).toBe('/card-img/cards/a.png');
  });
  it('gives null for other hosts, no url and non-urls', () => {
    expect(sameOriginCardUrl('https://example.com/cards/a.png')).toBeNull();
    expect(sameOriginCardUrl('https://vynthra.s3.ap-southeast-2.amazonaws.com.evil.test/a.png')).toBeNull();
    expect(sameOriginCardUrl(undefined)).toBeNull();
    expect(sameOriginCardUrl('')).toBeNull();
    expect(sameOriginCardUrl('not a url')).toBeNull();
  });
});

describe('wrapThai', () => {
  const measure = (s: string) => [...s].length * 10;
  it('keeps a short text on one line', () => {
    expect(wrapThai('สวัสดี', 200, measure)).toEqual(['สวัสดี']);
  });
  it('breaks a long text so no line is wider than the limit, and loses nothing', () => {
    const text = 'เสน่ห์และความอ่อนโยนของคุณซ้อนอยู่ครบ ไพ่บอกทางไว้ให้แล้ว ขอให้พบแต่สิ่งดี ๆ';
    const lines = wrapThai(text, 150, measure);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(measure(l)).toBeLessThanOrEqual(150);
    expect(lines.join('').replace(/\s/g, '')).toBe(text.replace(/\s/g, ''));
  });
  it('splits a word longer than a whole line by characters', () => {
    const lines = wrapThai('กขคงจฉชซฌญ', 30, measure);
    for (const l of lines) expect(measure(l)).toBeLessThanOrEqual(30);
    expect(lines.join('')).toBe('กขคงจฉชซฌญ');
  });
  it('keeps explicit line breaks and gives nothing for empty text', () => {
    expect(wrapThai('ก\nข', 200, measure)).toEqual(['ก', 'ข']);
    expect(wrapThai('', 200, measure)).toEqual([]);
  });
});

const cards = Array.from({ length: 12 }, (_, i) => ({
  _id: `c${i}`,
  name: { th: `เทพ${i}` },
  imageUrl: `https://vynthra.s3.ap-southeast-2.amazonaws.com/cards/${i}.png`,
}));
function state(focus: number | null): RitualState {
  return {
    cards,
    positions: cards.map((_, i) => ({ _id: `p${i}` })),
    focus,
    order: revealOrder(focus),
    revealed: 12,
    phase: 'open',
    readSet: [],
    ready: Array<boolean>(12).fill(true),
    failed: Array<boolean>(12).fill(false),
  };
}

describe('overviewSpec', () => {
  it('puts the focus house in the middle with the next two in order', () => {
    const s = overviewSpec(state(6), () => null, false, 'x.test');
    expect(s.kind).toBe('overview');
    expect(s.cards).toHaveLength(3);
    expect(s.cards.map((c) => c.name)).toEqual(['เทพ6', 'เทพ0', 'เทพ1']);
  });
  it('uses house 1 in the middle without a focus', () => {
    const s = overviewSpec(state(null), () => null, false, 'x.test');
    expect(s.cards.map((c) => c.name)).toEqual(['เทพ0', 'เทพ1', 'เทพ2']);
  });
  it('names the house only when asked', () => {
    expect(overviewSpec(state(6), () => null, false, 'h').houseLabel).toBeNull();
    expect(overviewSpec(state(6), () => null, true, 'h').houseLabel).toBe('เรือนความรัก');
  });
  it('quotes the lead of the middle house, or the fallback', () => {
    expect(overviewSpec(state(6), (i) => (i === 6 ? 'ประโยคนำ' : 'อื่น'), false, 'h').quote).toBe('ประโยคนำ');
    expect(overviewSpec(state(6), () => null, false, 'h').quote).toBe(FALLBACK_QUOTE);
    expect(FALLBACK_QUOTE).toBe('ไพ่บอกทางไว้ให้แล้ว');
  });
  it('carries the host', () => {
    expect(overviewSpec(state(null), () => null, false, 'vynthra-web.vercel.app').host).toBe('vynthra-web.vercel.app');
  });
});

describe('singleSpec', () => {
  it('has one card and never a house name, even for the focus house', () => {
    const s = singleSpec(state(6), 6, 'ประโยค', 'h');
    expect(s.kind).toBe('single');
    expect(s.cards).toEqual([{ name: 'เทพ6', imageUrl: cards[6].imageUrl }]);
    expect(s.houseLabel).toBeNull();
    expect(s.quote).toBe('ประโยค');
  });
  it('falls back without a lead', () => {
    expect(singleSpec(state(null), 2, null, 'h').quote).toBe(FALLBACK_QUOTE);
  });
});
