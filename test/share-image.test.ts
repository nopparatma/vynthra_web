import { describe, expect, it } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { revealOrder } from '../lib/ritual/houses';
import { FALLBACK_QUOTE, fitLines, hasLead, overviewSpec, QUOTE_LAST_BASELINE, QUOTE_LINE_HEIGHT, sameOriginCardUrl, shareLayout, singleSpec, wrapThai } from '../lib/share-image';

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
  it('quotes the lead of the middle house only when the house name is shown, otherwise the neutral line', () => {
    const lead = (i: number) => (i === 6 ? 'ประโยคนำ' : 'อื่น');
    expect(overviewSpec(state(6), lead, true, 'h').quote).toBe('ประโยคนำ');
    expect(overviewSpec(state(6), lead, false, 'h').quote).toBe(FALLBACK_QUOTE);
    expect(hasLead(overviewSpec(state(6), lead, false, 'h'))).toBe(false);
    expect(overviewSpec(state(6), () => null, true, 'h').quote).toBe(FALLBACK_QUOTE);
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

describe('shareLayout', () => {
  const kinds = ['single', 'overview'] as const;
  for (const kind of kinds) {
    for (const house of [false, true]) {
      for (const lead of [false, true]) {
        if (kind === 'single' && house) continue;
        it(`fits three quote lines: ${kind}, house ${house}, lead ${lead}`, () => {
          const l = shareLayout(kind, house, lead);
          expect(l.maxLines).toBe(3);
          expect(l.quoteY + 2 * QUOTE_LINE_HEIGHT).toBeLessThanOrEqual(QUOTE_LAST_BASELINE);
          expect(l.houseY !== null).toBe(house);
          expect(l.saysY !== null).toBe(lead);
        });
      }
    }
  }
  it('stacks the pieces top to bottom', () => {
    const l = shareLayout('overview', true, true);
    expect(l.houseY!).toBeGreaterThan(l.cardY + l.cardH / 2);
    expect(l.saysY!).toBeGreaterThan(l.houseY!);
    expect(l.quoteY).toBeGreaterThan(l.saysY!);
  });
});

describe('fitLines', () => {
  const measure = (s: string) => [...s].length * 10;
  it('keeps a quote that fits as it is', () => {
    expect(fitLines('สั้น ๆ', 300, 3, measure)).toEqual(['สั้น ๆ']);
  });
  it('cuts a long quote at maxLines and the dots stay inside the width', () => {
    const long = 'ก'.repeat(200);
    const lines = fitLines(long, 100, 3, measure);
    expect(lines).toHaveLength(3);
    expect(lines[2].endsWith('…')).toBe(true);
    for (const l of lines) expect(measure(l)).toBeLessThanOrEqual(100);
  });
  it('keeps the dots inside the width when the last line is exactly full', () => {
    const lines = fitLines('กขคงจฉชซฌญ'.repeat(3), 100, 2, measure);
    expect(lines).toHaveLength(2);
    expect(measure(lines[1])).toBeLessThanOrEqual(100);
    expect(lines[1].endsWith('…')).toBe(true);
  });
});

describe('grapheme-safe breaking', () => {
  const measure = (s: string) => [...s].length * 10;
  const marks = /^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  it('never starts a wrapped line with a combining mark', () => {
    const text = 'ได้ที่นี่ ได้ที่นี่ ได้ที่นี่ ได้ที่นี่'.replace(/ /g, '');
    for (const width of [20, 30, 40, 50, 60]) {
      const lines = wrapThai(text, width, measure);
      for (const l of lines) expect(l).not.toMatch(marks);
      expect(lines.join('')).toBe(text);
    }
  });
  it('cuts truncation on a grapheme boundary, so no mark is separated from its consonant', () => {
    const text = 'ได้ที่นี่'.repeat(10);
    for (const width of [40, 50, 60, 70]) {
      const lines = fitLines(text, width, 2, measure);
      const last = lines[1];
      expect(last.endsWith('…')).toBe(true);
      const body = last.slice(0, -1);
      expect(text.startsWith(lines[0] + body)).toBe(true);
      expect(text.slice(lines[0].length + body.length)).not.toMatch(marks);
    }
  });
});
