import { describe, expect, it } from 'vitest';
import { createHold } from '@/lib/hold';

describe('createHold', () => {
  it('accumulates across lifts and never passes 1', () => {
    const h = createHold(3000);
    h.press(0);
    h.release(1000);
    expect(h.progress(5000)).toBeCloseTo(1 / 3);
    h.press(5000);
    expect(h.progress(6000)).toBeCloseTo(2 / 3);
    expect(h.progress(7000)).toBe(1);
    expect(h.progress(60_000)).toBe(1);
  });

  it('does not move while lifted', () => {
    const h = createHold(3000);
    h.press(0);
    h.release(600);
    expect(h.progress(600)).toBeCloseTo(0.2);
    expect(h.progress(10_000)).toBeCloseTo(0.2);
  });

  it('ignores a release that was never pressed and a second press', () => {
    const h = createHold(3000);
    h.release(500);
    expect(h.progress(900)).toBe(0);
    h.press(1000);
    h.press(2000); // already down: the count keeps its start
    expect(h.progress(2000)).toBeCloseTo(1 / 3);
  });

  it('reset goes back to 0 and lifted', () => {
    const h = createHold(3000);
    h.press(0);
    h.release(1500);
    h.press(2000);
    h.reset();
    expect(h.progress(9000)).toBe(0);
    h.release(9500); // not pressed after the reset
    expect(h.progress(9600)).toBe(0);
  });
});
