import { describe, expect, it } from 'vitest';
import { BOX_H, BOX_W, cardRect, DIAL_CENTER } from '../components/houses/spread-geometry';

// Expected values worked out by hand from HousesSpreadPage.cardRect in houses_spread_page.dart:
// a = (i + 1) * 30deg, centre = (220, 348) + (162 sin a, -236 cos a), Rect.fromCenter(w, h).
describe('cardRect', () => {
  it('uses the 440 x 676 design box around (220, 348)', () => {
    expect(BOX_W).toBe(440);
    expect(BOX_H).toBe(676);
    expect(DIAL_CENTER).toEqual({ x: 220, y: 348 });
  });

  it('makes the summary card (house 12) larger than the others', () => {
    expect(cardRect(11)).toMatchObject({ w: 66, h: 119 });
    expect(cardRect(0)).toMatchObject({ w: 58, h: 90 });
    expect(cardRect(6)).toMatchObject({ w: 58, h: 90 });
  });

  it('puts house 1 at 30deg on the ellipse (rx 162, ry 236)', () => {
    // centre (301, 143.618...)
    const r = cardRect(0);
    expect(r.x).toBeCloseTo(272, 6);
    expect(r.y).toBeCloseTo(98.618004707, 6);
  });

  it('puts house 7 at 210deg, opposite house 1', () => {
    // centre (139, 552.381...)
    const r = cardRect(6);
    expect(r.x).toBeCloseTo(110, 6);
    expect(r.y).toBeCloseTo(507.381995293, 6);
  });

  it('puts the summary card at the top of the dial', () => {
    // a = 360deg: centre (220, 112)
    const r = cardRect(11);
    expect(r.x).toBeCloseTo(187, 6);
    expect(r.y).toBeCloseTo(52.5, 6);
  });
});
