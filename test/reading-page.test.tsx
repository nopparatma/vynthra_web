import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { HOUSE_ABOUT, HOUSE_SHORT, revealOrder } from '../lib/ritual/houses';
import type { Card } from '../lib/types';

const retry = vi.fn();
const markRead = vi.fn();
const replace = vi.fn();
let param = '3';
let path: string | null = null;
let texts: (string | null)[] = [];
let current: { ritual: { retry: typeof retry; markRead: typeof markRead; reading: (i: number) => string | null }; state: RitualState } | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn(), back: vi.fn() }),
  useParams: () => ({ n: '%%drp:n:8cf35460c85f8%%' }),
  usePathname: () => path ?? `/houses/reading/${param}`,
}));
vi.mock('@/components/houses/RitualProvider', () => ({ useRequireRitual: () => current }));
vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; prefetch?: boolean; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const { default: ReadingPage } = await import('../components/houses/ReadingPage');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cards: Card[] = Array.from({ length: 12 }, (_, i) => ({
  _id: `c${i}`,
  name: { th: `เทพ${i}` },
  imageUrl: `https://img.test/${i}.png`,
  description: [{ category: { th: 'ความหมายของไพ่' }, content: { th: `ความหมายใบ ${i}` } }],
}));
const flags = (on: number[]) => Array.from({ length: 12 }, (_, i) => on.includes(i));

function state(over: Partial<RitualState> = {}): RitualState {
  return {
    cards,
    positions: Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}`, name: { th: `คู่ครอง${i}` } })),
    focus: null,
    order: revealOrder(null),
    revealed: 12,
    phase: 'open',
    readSet: [],
    ready: flags([2]),
    failed: flags([]),
    ...over,
  };
}
const use = (s: RitualState, t: Record<number, string> = {}) => {
  texts = Array.from({ length: 12 }, (_, i) => t[i] ?? null);
  current = { ritual: { retry, markRead, reading: (i) => texts[i] }, state: s };
};

let root: Root;
let host: HTMLDivElement;
const show = () => act(async () => root.render(<ReadingPage />));
const text = () => host.textContent ?? '';

beforeEach(() => {
  retry.mockClear();
  markRead.mockClear();
  replace.mockClear();
  param = '3';
  path = null;
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await act(async () => root.unmount());
  host.remove();
});

describe('who may see it', () => {
  it('sends house not yet face up to the spread', async () => {
    use(state({ revealed: 1 }));
    await show();
    expect(replace).toHaveBeenCalledWith('/houses/spread');
  });

  it.each(['0', '13', 'abc'])('sends n=%s to the spread', async (n) => {
    param = n;
    use(state());
    await show();
    expect(replace).toHaveBeenCalledWith('/houses/spread');
  });

  it('stays while other cards are still turning, and says it is reading when its text is not ready', async () => {
    use(state({ phase: 'revealing', revealed: 6, ready: flags([]) }));
    await show();
    expect(replace).not.toHaveBeenCalled();
    expect(text()).toContain('กำลังอ่านไพ่ของคุณ');
  });

  it('shows the reading of a face-up house while the phase is still revealing', async () => {
    use(state({ phase: 'revealing', revealed: 6 }), { 2: '<p>ข้อความ</p>' });
    await show();
    expect(replace).not.toHaveBeenCalled();
    expect(text()).toContain('ข้อความ');
    expect(markRead).toHaveBeenCalledWith(2);
  });

  it('sends a house that is still face down to the spread while revealing', async () => {
    param = '9';
    use(state({ phase: 'revealing', revealed: 6 }));
    await show();
    expect(replace).toHaveBeenCalledWith('/houses/spread');
  });

  it('does not redirect once the URL has left the reading route', async () => {
    path = '/houses/spread';
    use(state());
    await show();
    expect(replace).not.toHaveBeenCalled();
  });

  it('stays when the house is face up', async () => {
    use(state(), { 2: '<p>ข้อความ</p>' });
    await show();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('the reading', () => {
  it('says it is reading while the text has not come, and does not mark it read', async () => {
    use(state());
    await show();
    expect(text()).toContain('กำลังอ่านไพ่ของคุณ');
    expect(markRead).not.toHaveBeenCalled();
  });

  it('offers a retry for this house when it failed', async () => {
    use(state({ ready: flags([]), failed: flags([2]) }));
    await show();
    expect(text()).toContain('การเชื่อมต่อขาดหายไป');
    const button = [...host.querySelectorAll('button')].find((b) => b.textContent === 'ลองอีกครั้ง')!;
    await act(async () => button.click());
    expect(retry).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('marks the house read once the text shows', async () => {
    use(state(), { 2: '<p>ข้อความ</p>' });
    await show();
    expect(markRead).toHaveBeenCalledWith(2);
    expect(text()).toContain('ข้อความ');
  });

  it('draws the head: number, short name, full name with about, card name', async () => {
    use(state(), { 2: '<p>x</p>' });
    await show();
    expect(text()).toContain('เรือนที่ 3 จาก 12');
    expect(host.querySelector('h1')?.textContent).toBe(HOUSE_SHORT[2]);
    expect(text()).toContain(`เรือนคู่ครอง2 ${HOUSE_ABOUT[2]}`);
    expect(text()).toContain('ไพ่เทพ2');
  });

  it('keeps the backend header out of sight with CSS, not by editing the html', async () => {
    use(state(), { 2: '<div class="header"><h1>หัวเดิม</h1></div><p>เนื้อ</p>' });
    await show();
    expect(host.querySelector('.header')).not.toBeNull();
  });
});

describe('the lead box', () => {
  it('shows the lead in "ไพ่บอกว่า" once on the page', async () => {
    use(state(), { 2: '<p class="lead">ประโยคนำ</p><p>เนื้อ</p>' });
    await show();
    expect(text()).toContain('ไพ่บอกว่า');
    expect(text().split('ประโยคนำ')).toHaveLength(2);
  });

  it.each([
    ['no lead', '<p>เนื้อ</p>'],
    ['an empty lead', '<p class="lead">  </p><p>เนื้อ</p>'],
  ])('has no box with %s', async (_, html) => {
    use(state(), { 2: html });
    await show();
    expect(text()).not.toContain('ไพ่บอกว่า');
    expect(text()).toContain('เนื้อ');
  });
});

describe("the card's own meaning", () => {
  it('shows the section when the card has one', async () => {
    use(state(), { 2: '<p>เนื้อ</p>' });
    await show();
    expect(text()).toContain('ความหมายของไพ่');
    expect(text()).toContain('ความหมายใบ 2');
  });

  it('leaves it out when the card has none', async () => {
    const bare = cards.map((c, i) => (i === 2 ? { ...c, description: [{ category: { th: 'อื่น' }, content: { th: 'อื่น ๆ' } }] } : c));
    use({ ...state(), cards: bare }, { 2: '<p>เนื้อ</p>' });
    await show();
    expect(text()).not.toContain('ความหมายของไพ่');
  });
});

describe('the focus pill', () => {
  it('shows for the focus house only', async () => {
    use(state({ focus: 2, order: revealOrder(2) }), { 2: '<p>x</p>' });
    await show();
    expect(text()).toContain('เรื่องในใจคุณ');
  });

  it('is absent for another house', async () => {
    use(state({ focus: 5, order: revealOrder(5) }), { 2: '<p>x</p>' });
    await show();
    expect(text()).not.toContain('เรื่องในใจคุณ');
  });
});

describe('the next-house card', () => {
  const link = () => [...host.querySelectorAll('a')].find((a) => a.textContent?.includes('เรือนถัดไป') || a.textContent?.includes('เรือนสุดท้าย'));

  it('links to the next house in order with its short name', async () => {
    use(state(), { 2: '<p>x</p>' });
    await show();
    expect(link()?.getAttribute('href')).toBe('/houses/reading/4');
    expect(link()?.textContent).toContain(HOUSE_SHORT[3]);
  });

  it('follows reveal order: after the focus house comes house 1', async () => {
    use(state({ focus: 2, order: revealOrder(2) }), { 2: '<p>x</p>' });
    await show();
    expect(link()?.getAttribute('href')).toBe('/houses/reading/1');
  });

  it('goes to the spread while the next card is still turning', async () => {
    use(state({ revealed: 3 }), { 2: '<p>x</p>' });
    await show();
    expect(link()?.getAttribute('href')).toBe('/houses/spread');
    expect(link()?.textContent).toContain('ไพ่ใบถัดไปกำลังเปิด');
  });

  it('is "เรือนสุดท้าย" to the end for the last house', async () => {
    param = '12';
    use(state({ ready: flags([11]) }), { 11: '<p>x</p>' });
    await show();
    expect(link()?.getAttribute('href')).toBe('/houses/end');
    expect(link()?.textContent).toContain('เรือนสุดท้าย');
  });
});

describe('the foot', () => {
  it('counts the houses read and links to the spread', async () => {
    use(state({ readSet: [0, 1] }), { 2: '<p>x</p>' });
    await show();
    expect(text()).toContain('อ่านแล้ว 2 จาก 12 เรือน');
    const all = [...host.querySelectorAll('a')].find((a) => a.textContent === 'ดูไพ่ทั้ง 12 ใบ');
    expect(all?.getAttribute('href')).toBe('/houses/spread');
  });

  it('shows the save button only when it is given a handler, and calls it with the house', async () => {
    use(state(), { 2: '<p>x</p>' });
    await show();
    expect([...host.querySelectorAll('button')].some((b) => b.textContent?.includes('บันทึกภาพไพ่ใบนี้'))).toBe(false);
    const save = vi.fn();
    await act(async () => root.render(<ReadingPage onSaveImage={save} />));
    const button = [...host.querySelectorAll('button')].find((b) => b.textContent?.includes('บันทึกภาพไพ่ใบนี้'))!;
    await act(async () => button.click());
    expect(save).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('scrolls to the top when the house changes', async () => {
    const scroll = vi.mocked(window.scrollTo);
    use(state(), { 2: '<p>x</p>', 3: '<p>y</p>' });
    await show();
    scroll.mockClear();
    param = '4';
    use(state({ ready: flags([2, 3]) }), { 2: '<p>x</p>', 3: '<p>y</p>' });
    await show();
    expect(scroll).toHaveBeenCalledWith(0, 0);
  });
});
