import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { HOUSE_SHORT, revealOrder } from '../lib/ritual/houses';
import type { Card } from '../lib/types';

const retry = vi.fn();
let current: { ritual: { retry: typeof retry }; state: RitualState } | null = null;

vi.mock('@/components/houses/RitualProvider', () => ({ useRequireRitual: () => current }));
vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; prefetch?: boolean; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const { default: SpreadPage } = await import('../components/houses/SpreadPage');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let run = 0;
let cards: Card[] = [];
const makeCards = (): Card[] =>
  Array.from({ length: 12 }, (_, i) => ({
    _id: `r${run}c${i}`,
    name: { th: `ไพ่ใบที่ ${i}` },
    imageUrl: `https://img.test/${i}.png`,
    description: [{ category: { th: `หัวข้อ ${i}` }, content: { th: `เนื้อหา ${i}` } }],
  }));

const flags = (on: number[]) => Array.from({ length: 12 }, (_, i) => on.includes(i));

function state(over: Partial<RitualState> = {}): RitualState {
  return {
    cards,
    positions: Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}` })),
    focus: null,
    order: revealOrder(null),
    revealed: 0,
    phase: 'revealing',
    readSet: [],
    ready: flags([]),
    failed: flags([]),
    ...over,
  };
}
const use = (s: RitualState) => {
  current = { ritual: { retry }, state: s };
};

let root: Root;
let host: HTMLDivElement;
const show = (mode: 'visible' | 'hidden' = 'visible') =>
  act(async () => {
    root.render(
      <Activity mode={mode}>
        <SpreadPage />
      </Activity>,
    );
  });
const tiles = () => [...host.querySelectorAll('li')];
const tile = (i: number) => tiles()[i];
const text = () => host.textContent ?? '';

beforeEach(() => {
  retry.mockClear();
  run += 1;
  cards = makeCards();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('tiles', () => {
  it('ready and read tiles link to the reading; down, turning and waiting tiles are neither link nor button', async () => {
    use(state({ revealed: 3, ready: flags([0, 1]), readSet: [0] }));
    await show();
    expect(tile(0).querySelector('a')?.getAttribute('href')).toBe('/houses/reading/1');
    expect(tile(1).querySelector('a')?.getAttribute('href')).toBe('/houses/reading/2');
    for (const i of [2, 3, 4, 11]) {
      expect(tile(i).querySelector('a'), `tile ${i}`).toBeNull();
      expect(tile(i).querySelector('button'), `tile ${i}`).toBeNull();
    }
    expect(tile(0).textContent).toContain('อ่านแล้ว');
    expect(tile(1).textContent).toContain('แตะอ่าน');
    expect(tile(2).textContent).toContain('กำลังอ่าน');
    expect(tile(3).textContent).toContain('กำลังเปิด');
    expect(tile(4).textContent).not.toMatch(/แตะอ่าน|กำลัง|อ่านแล้ว/);
  });

  it('a failed tile is a button that retries that house only', async () => {
    use(state({ revealed: 4, ready: flags([0]), failed: flags([2]) }));
    await show();
    const button = tile(2).querySelector('button')!;
    expect(button.textContent).toContain('ลองอีกครั้ง');
    expect(tile(2).querySelector('a')).toBeNull();
    await act(async () => button.click());
    expect(retry).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('is always in house order 1-12 even when the order starts at house 7', async () => {
    use(state({ focus: 6, order: revealOrder(6), revealed: 2 }));
    await show();
    expect(tiles()).toHaveLength(12);
    tiles().forEach((li, i) => {
      expect(li.textContent).toContain(String(i + 1));
      expect(li.textContent).toContain(HOUSE_SHORT[i]);
    });
    expect(tile(6).textContent).toContain('กำลังอ่าน');
    expect(tile(0).textContent).toContain('กำลังอ่าน');
    expect(tile(1).textContent).toContain('กำลังเปิด');
  });

  it('the focus house is marked "ในใจคุณ" on its tile by the grid only while still face down', async () => {
    use(state({ focus: 6, revealed: 2 }));
    await show();
    expect(tile(6).textContent).toContain('ในใจคุณ');
    expect(tile(5).textContent).not.toContain('ในใจคุณ');
  });
});

describe('focus card', () => {
  it('shows the short name, and a link to read once ready', async () => {
    use(state({ focus: 6, order: revealOrder(6), revealed: 3, ready: flags([6]) }));
    await show();
    const link = [...host.querySelectorAll('a')].find((a) => a.textContent?.includes('อ่านเลย'));
    expect(text()).toContain('เรื่องในใจคุณ');
    expect(text()).toContain('เรือนที่ 7');
    expect(text()).toContain('ไพ่ใบที่ 6');
    expect(link?.getAttribute('href')).toBe('/houses/reading/7');
  });

  it('while the reading has not come it says so and has no link', async () => {
    use(state({ focus: 6, order: revealOrder(6), revealed: 3 }));
    await show();
    expect(text()).toContain('กำลังอ่านไพ่ของคุณ');
    expect([...host.querySelectorAll('a')].some((a) => a.textContent?.includes('อ่านเลย'))).toBe(false);
  });

  it('offers a retry for the focus house when its reading failed', async () => {
    use(state({ focus: 6, order: revealOrder(6), revealed: 3, failed: flags([6]) }));
    await show();
    const buttons = [...host.querySelectorAll('button')].filter((b) => b.textContent?.includes('ลองอีกครั้ง'));
    expect(buttons).toHaveLength(2);
    await act(async () => buttons[0].click());
    expect(retry).toHaveBeenCalledExactlyOnceWith(6);
  });

  it('is absent without a focus', async () => {
    use(state({ revealed: 3, ready: flags([0]) }));
    await show();
    expect(text()).not.toContain('เรื่องในใจคุณ');
    expect(text()).not.toContain('อ่านเลย');
  });
});

describe('status box', () => {
  it('shows the title and detail from the ritual and the stay-safe line', async () => {
    use(state({ revealed: 4 }));
    await show();
    expect(text()).toContain('กำลังเปิดเรือนที่ 5 บุตรบริวาร');
    expect(text()).toContain('เปิดแล้ว 4 จาก 12 ใบ เหลืออีก 8 ใบ');
    expect(text()).toContain('ปิดหน้านี้แล้วกลับมาได้ ไพ่ของคุณยังอยู่ครบ');
    expect(host.querySelector('[role="progressbar"]')).not.toBeNull();
  });

  it('says it could not connect when every reading failed', async () => {
    use(state({ revealed: 12, phase: 'open', failed: flags([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) }));
    await show();
    expect(text()).toContain('เชื่อมต่อไม่สำเร็จ');
    expect(host.querySelectorAll('button')).toHaveLength(12);
  });

  it('introduces the card turned most recently while readings are still coming', async () => {
    use(state({ revealed: 4 }));
    await show();
    expect(text()).toContain('ระหว่างรอ รู้จักไพ่ที่เพิ่งเปิด');
    expect(text()).toContain('หัวข้อ 3');
    expect(text()).toContain('เนื้อหา 3');
  });

  it('leaves the card story out when that card has no description, or nothing is face up', async () => {
    const bare = cards.map((c, i) => (i === 3 ? { ...c, description: undefined } : c));
    use(state({ cards: bare, revealed: 4 }));
    await show();
    expect(text()).not.toContain('ระหว่างรอ');
    use(state({ revealed: 0 }));
    await show();
    expect(text()).not.toContain('ระหว่างรอ');
  });

  it('drops the card story once every reading is ready', async () => {
    use(state({ revealed: 12, phase: 'open', ready: flags([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) }));
    await show();
    expect(text()).toContain('ไพ่ของคุณพร้อมครบ 12 เรือนแล้ว');
    expect(text()).not.toContain('ระหว่างรอ');
  });
});

describe('status box height', () => {
  const slot = () => host.querySelector('section')!.lastElementChild!;

  it('keeps the story area, empty, once every reading is ready', async () => {
    use(state({ revealed: 4 }));
    await show();
    expect(slot().textContent).toContain('ระหว่างรอ รู้จักไพ่ที่เพิ่งเปิด');
    use(state({ revealed: 12, phase: 'open', ready: flags([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) }));
    await show();
    expect(slot().textContent).toBe('');
    expect(host.querySelector('section')!.querySelector('h3')).toBeNull();
  });

  it('keeps the story area while the latest card has no story', async () => {
    const bare = cards.map((c, i) => (i === 3 ? { ...c, description: undefined } : c));
    use(state({ cards: bare, revealed: 4 }));
    await show();
    expect(slot().textContent).toBe('');
    expect(host.querySelector('section')!.children.length).toBeGreaterThan(3);
  });

  it('leaves the story area out when no card has a story at all', async () => {
    use(state({ cards: cards.map((c) => ({ ...c, description: undefined })), revealed: 4 }));
    await show();
    expect(host.querySelector('section')!.querySelector('h3')).toBeNull();
    expect(host.querySelector('section')!.lastElementChild!.textContent).toContain('ปิดหน้านี้แล้วกลับมาได้');
  });

  it('puts aria-live on the title and detail only, not on the story', async () => {
    use(state({ revealed: 4 }));
    await show();
    const live = host.querySelector('[aria-live]')!;
    expect(live.textContent).toContain('กำลังเปิดเรือนที่ 5');
    expect(live.textContent).not.toContain('ระหว่างรอ');
    expect(host.querySelector('section')!.hasAttribute('aria-live')).toBe(false);
  });
});

describe('flip animation', () => {
  const flipping = (i: number) => tile(i).querySelector('[data-flip]') !== null;

  it('plays once per card: a card already shown face up does not flip again when the page is shown again', async () => {
    use(state({ revealed: 1, ready: flags([0]) }));
    await show();
    expect(flipping(0)).toBe(true);
    await show('hidden');
    await show('visible');
    expect(flipping(0)).toBe(false);
  });

  it('a new mount does not replay a card that was already turned', async () => {
    use(state({ revealed: 2, ready: flags([0, 1]) }));
    await show();
    await act(async () => root.unmount());
    root = createRoot(host);
    await show();
    expect(flipping(0)).toBe(false);
    expect(flipping(1)).toBe(false);
  });

  it('flips again in a later ritual that draws the same card into the same house', async () => {
    use(state({ revealed: 1, ready: flags([0]) }));
    await show();
    expect(flipping(0)).toBe(true);
    await act(async () => root.unmount());
    root = createRoot(host);
    const other = cards.map((c, i) => (i === 5 ? { ...c, _id: `other${run}` } : c));
    use(state({ cards: other, revealed: 1, ready: flags([0]) }));
    await show();
    expect(flipping(0)).toBe(true);
  });
});
