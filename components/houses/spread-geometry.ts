/**
 * The wheel of twelve houses is laid out on a 440 x 676 design box that scales to the screen,
 * as in HousesSpreadPage (houses_spread_page.dart).
 */
export const BOX_W = 440;
export const BOX_H = 676;
export const DIAL_CENTER = { x: 220, y: 348 } as const;
const RX = 162;
const RY = 236;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A point on the ellipse (rx, ry) around the dial centre, at `deg` clockwise from 12 o'clock. */
export function onEllipse(deg: number, rx: number, ry: number): { x: number; y: number } {
  const a = (deg * Math.PI) / 180;
  return { x: DIAL_CENTER.x + rx * Math.sin(a), y: DIAL_CENTER.y - ry * Math.cos(a) };
}

/** House i (0..11) sits at (i + 1) * 30deg; the summary card (11) is larger and sits at the top. */
export function cardRect(i: number): Rect {
  const [w, h] = i === 11 ? [66, 119] : [58, 90];
  const c = onEllipse((i + 1) * 30, RX, RY);
  return { x: c.x - w / 2, y: c.y - h / 2, w, h };
}
