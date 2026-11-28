import type { RitualState } from './ritual/engine';
import { HOUSE_SHORT } from './ritual/houses';

/** The bucket the card pictures live in. It has no CORS, so the canvas reads it through a rewrite on our own host. */
export const CARD_IMG_HOST = 'vynthra.s3.ap-southeast-2.amazonaws.com';

/** What the picture says when the reading has no lead sentence. */
export const FALLBACK_QUOTE = 'ไพ่บอกทางไว้ให้แล้ว';

/** `/card-img/...` for a picture on the card bucket; null for another host, no url or a non-url. */
export function sameOriginCardUrl(imageUrl: string | undefined): string | null {
  if (!imageUrl) return null;
  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }
  return url.hostname === CARD_IMG_HOST ? `/card-img${url.pathname}` : null;
}

/**
 * Breaks text into lines no wider than maxWidth by `measure`, at word boundaries when the browser can
 * find them (Intl.Segmenter), else by character. A word wider than a line is cut by character.
 * Explicit line breaks are kept; spaces at the ends of a line are dropped.
 */
export function wrapThai(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const segmenter =
    typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const pieces = (s: string): string[] =>
    segmenter ? Array.from(segmenter.segment(s), (p) => p.segment) : Array.from(s);

  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    const flush = () => {
      const t = line.trim();
      if (t) out.push(t);
      line = '';
    };
    for (const piece of pieces(paragraph)) {
      if (measure((line + piece).trimEnd()) <= maxWidth) {
        line += piece;
        continue;
      }
      flush();
      if (measure(piece.trim()) <= maxWidth) {
        line = piece.trimStart();
        continue;
      }
      // a single word wider than a line
      for (const ch of Array.from(piece)) {
        if (line && measure(line + ch) > maxWidth) flush();
        line += ch;
      }
    }
    flush();
  }
  return out;
}

export interface ShareSpec {
  kind: 'overview' | 'single';
  /** overview: three cards, the middle one first; single: one card. */
  cards: { name: string; imageUrl?: string }[];
  quote: string;
  houseLabel: string | null;
  host: string;
}

/** Whether the quote is a real lead from the reading rather than the fallback. */
export const hasLead = (spec: ShareSpec): boolean => spec.quote !== FALLBACK_QUOTE;

const faceOf = (s: RitualState, i: number) => ({ name: s.cards[i]?.name?.th ?? '', imageUrl: s.cards[i]?.imageUrl });

/** The cards of the overview: the focus house (else house 1) in the middle, the next two in reveal order beside it. */
export function overviewSpec(
  s: RitualState,
  leadOf: (i: number) => string | null,
  showHouse: boolean,
  host: string,
): ShareSpec {
  const centre = s.focus ?? 0;
  const at = Math.max(0, s.order.indexOf(centre));
  const beside = [1, 2].map((d) => s.order[(at + d) % s.order.length]);
  return {
    kind: 'overview',
    cards: [centre, ...beside].map((i) => faceOf(s, i)),
    quote: leadOf(centre) ?? FALLBACK_QUOTE,
    houseLabel: showHouse ? `เรือน${HOUSE_SHORT[centre]}` : null,
    host,
  };
}

export function singleSpec(s: RitualState, i: number, lead: string | null, host: string): ShareSpec {
  return { kind: 'single', cards: [faceOf(s, i)], quote: lead ?? FALLBACK_QUOTE, houseLabel: null, host };
}

/** Vertical layout of the saved picture (1080 x 1920), in canvas px. Pure so the line budget can be tested. */
export interface ShareLayout {
  cardY: number;
  cardW: number;
  cardH: number;
  /** Baseline of the card name under the card (single mode only). */
  nameY: number | null;
  houseY: number | null;
  saysY: number | null;
  /** Baseline of the first quote line. */
  quoteY: number;
  /** How many quote lines fit above the host line (at most QUOTE_MAX_LINES). */
  maxLines: number;
}

export const QUOTE_LINE_HEIGHT = 112;
export const QUOTE_MAX_LINES = 3;
/** The last quote baseline may not go lower than this (the host line sits at 1850). */
export const QUOTE_LAST_BASELINE = 1780;

export function shareLayout(kind: ShareSpec['kind'], hasHouse: boolean, hasLead: boolean): ShareLayout {
  const overview = kind === 'overview';
  const cardY = overview ? 880 : 920;
  const cardW = overview ? 330 : 353;
  const cardH = overview ? 600 : 640;
  let cursor = cardY + cardH / 2 + (overview ? 110 : 85);
  let nameY: number | null = null;
  if (!overview) {
    nameY = cursor;
    cursor += 90;
  }
  let houseY: number | null = null;
  if (hasHouse) {
    houseY = cursor;
    cursor += 100;
  }
  let saysY: number | null = null;
  if (hasLead) {
    saysY = cursor;
    cursor += 100;
  }
  const fit = Math.floor((QUOTE_LAST_BASELINE - cursor) / QUOTE_LINE_HEIGHT) + 1;
  return { cardY, cardW, cardH, nameY, houseY, saysY, quoteY: cursor, maxLines: Math.max(1, Math.min(QUOTE_MAX_LINES, fit)) };
}

/** Wraps the quote and, when it is longer than maxLines, cuts it with "…" without passing maxWidth. */
export function fitLines(text: string, maxWidth: number, maxLines: number, measure: (s: string) => number): string[] {
  const lines = wrapThai(text, maxWidth, measure);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = Array.from(kept[maxLines - 1]);
  while (last.length > 0 && measure(`${last.join('')}…`) > maxWidth) last.pop();
  kept[maxLines - 1] = `${last.join('').trimEnd()}…`;
  return kept;
}

// ---- canvas drawing (browser only, checked by eye: jsdom has no canvas) ----

const W = 1080;
const H = 1920;
const IMAGE_TIMEOUT_MS = 10_000;

/** Resolves null (never rejects, never hangs) when the picture cannot be loaded in time. */
function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const done = (ok: boolean) => {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      resolve(ok && img.naturalWidth > 0 ? img : null);
    };
    const timer = setTimeout(() => done(false), IMAGE_TIMEOUT_MS);
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** The picture of a card, or the cream face with a gold star and the card name when there is no picture. */
function drawCard(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  name: string,
  w: number,
  h: number,
  family: string,
) {
  const r = w * 0.07;
  ctx.save();
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  ctx.clip();
  if (img) {
    drawCover(ctx, img, -w / 2, -h / 2, w, h);
  } else {
    ctx.fillStyle = '#f3ebd8';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#b8892e';
    const sy = -h * 0.12;
    const sr = w * 0.16;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI / 4) * k - Math.PI / 2;
      const rr = k % 2 === 0 ? sr : sr * 0.28;
      ctx.lineTo(Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14122b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const size = Math.round(w * 0.1);
    ctx.font = `700 ${size}px ${family}`;
    const lines = wrapThai(name, w * 0.82, (s) => ctx.measureText(s).width).slice(0, 4);
    lines.forEach((l, n) => ctx.fillText(l, 0, h * 0.14 + n * size * 1.4));
  }
  ctx.restore();
  ctx.save();
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(233, 209, 139, 0.55)';
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the share picture (1080 x 1920 PNG) the way the preview on the closing page is laid out.
 * A card picture that cannot be loaded (or has no url) becomes the cream face with its name, never a hang.
 * Rejects only when the canvas itself cannot be made.
 */
export async function renderShareImage(spec: ShareSpec): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  try {
    await document.fonts.ready;
    // the bold face is only fetched when something uses it
    await Promise.race([document.fonts.load(`700 40px ${family}`), new Promise((r) => setTimeout(r, 3000))]);
  } catch {
    // draw with whatever font is there
  }

  const [nebula, logo, ...faces] = await Promise.all([
    loadImage('/images/nebula.jpg'),
    loadImage('/images/vynthra_logo.png'),
    ...spec.cards.map((c) => loadImage(sameOriginCardUrl(c.imageUrl))),
  ]);

  // background: nebula, a gold glow behind the cards, a darkening toward the foot
  ctx.fillStyle = '#05060a';
  ctx.fillRect(0, 0, W, H);
  if (nebula) drawCover(ctx, nebula, 0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 880, 0, W / 2, 880, 760);
  glow.addColorStop(0, 'rgba(233, 201, 115, 0.28)');
  glow.addColorStop(1, 'rgba(233, 201, 115, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const dark = ctx.createLinearGradient(0, 0, 0, H);
  dark.addColorStop(0, 'rgba(5, 6, 10, 0.1)');
  dark.addColorStop(0.55, 'rgba(5, 6, 10, 0.35)');
  dark.addColorStop(1, 'rgba(5, 6, 10, 0.92)');
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  if (logo) ctx.drawImage(logo, (W - 300) / 2, 90, 300, 300);

  const title = 'ไพ่ 12 เรือน ของฉัน';
  ctx.font = `700 100px ${family}`;
  const tw = ctx.measureText(title).width;
  const foil = ctx.createLinearGradient((W - tw) / 2, 0, (W + tw) / 2, 0);
  foil.addColorStop(0, '#fbefc4');
  foil.addColorStop(0.45, '#e9c873');
  foil.addColorStop(1, '#c9963a');
  ctx.fillStyle = foil;
  ctx.fillText(title, W / 2, 500);

  const lay = shareLayout(spec.kind, spec.houseLabel !== null, hasLead(spec));
  const name0 = spec.cards[0].name;
  if (spec.kind === 'overview') {
    const sides: [number, number][] = [
      [1, -1],
      [2, 1],
    ];
    for (const [n, dir] of sides) {
      if (!spec.cards[n]) continue;
      ctx.save();
      ctx.translate(W / 2 + dir * 235, lay.cardY + 40);
      ctx.rotate((dir * 12 * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 40;
      drawCard(ctx, faces[n], spec.cards[n].name, 290, 527, family);
      ctx.restore();
    }
  }
  ctx.save();
  ctx.translate(W / 2, lay.cardY);
  ctx.shadowColor = 'rgba(233, 209, 139, 0.6)';
  ctx.shadowBlur = 70;
  drawCard(ctx, faces[0], name0, lay.cardW, lay.cardH, family);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f1d98f';
  roundRect(ctx, -lay.cardW / 2, -lay.cardH / 2, lay.cardW, lay.cardH, 24);
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.restore();

  if (lay.nameY !== null && name0) {
    ctx.font = `700 64px ${family}`;
    ctx.fillStyle = '#f4f1ea';
    ctx.fillText(`ไพ่${name0}`, W / 2, lay.nameY);
  }
  if (spec.houseLabel && lay.houseY !== null) {
    ctx.font = `700 66px ${family}`;
    ctx.fillStyle = '#f1d98f';
    ctx.fillText(spec.houseLabel, W / 2, lay.houseY);
  }
  if (lay.saysY !== null) {
    ctx.font = `400 61px ${family}`;
    ctx.fillStyle = '#f1d98f';
    ctx.fillText('ไพ่บอกว่า', W / 2, lay.saysY);
  }

  ctx.font = `700 80px ${family}`;
  ctx.fillStyle = '#fbefc4';
  const lines = fitLines(spec.quote, 880, lay.maxLines, (t) => ctx.measureText(t).width);
  lines.forEach((l, n) => ctx.fillText(l, W / 2, lay.quoteY + n * QUOTE_LINE_HEIGHT));

  ctx.font = `400 56px ${family}`;
  ctx.fillStyle = '#cfc8bb';
  ctx.fillText(spec.host, W / 2, 1850);

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('could not encode the image'))), 'image/png');
    } catch (e) {
      reject(e instanceof Error ? e : new Error('could not encode the image'));
    }
  });
}
