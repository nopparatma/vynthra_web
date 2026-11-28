import { describe, expect, it } from 'vitest';
import { wheelPoints } from '../components/home/HouseWheel';

describe('wheelPoints', () => {
  const pts = wheelPoints(12, 0, 0, 100);

  it('starts at 12 o’clock and runs clockwise', () => {
    expect(pts).toHaveLength(12);
    expect(pts[0].x).toBeCloseTo(0);
    expect(pts[0].y).toBeCloseTo(-100);
    expect(pts[3].x).toBeCloseTo(100);
    expect(pts[3].y).toBeCloseTo(0);
    expect(pts[6].x).toBeCloseTo(0);
    expect(pts[6].y).toBeCloseTo(100);
    expect(pts[9].x).toBeCloseTo(-100);
  });

  it('offsets by the centre', () => {
    const p = wheelPoints(12, 195, 200, 116)[0];
    expect(p.x).toBeCloseTo(195);
    expect(p.y).toBeCloseTo(84);
  });
});
