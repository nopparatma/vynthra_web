import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { HOUSE_SHORT, revealOrder } from '../lib/ritual/houses';
import type { Card } from '../lib/types';

const replace = vi.fn();
const renderShareImage = vi.fn();
const saveImage = vi.fn();
const shareImage = vi.fn();
let texts: (string | null)[] = [];
let current: { ritual: { reading: (i: number) => string | null; retry: () => void; markRead: () => void }; state: RitualState } | null = null;

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push: vi.fn(), back: vi.fn() }) }));
vi.mock('@/components/houses/RitualProvider', () => ({ useRequireRitual: () => current }));
vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; prefetch?: boolean; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock('@/lib/share-image', async (orig) => ({ ...(await orig<typeof import('../lib/share-image')>()), renderShareImage }));
vi.mock('@/lib/share-file', () => ({ saveImage, shareImage }));

const { default: EndPage } = await import('../components/houses/EndPage');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cards: Card[] = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}`, name: { th: `เทพ${i}` } }));
function state(over: Partial<RitualState> = {}): RitualState {
  return {
    cards,
    positions: cards.map((_, i) => ({ _id: `p${i}` })),
    focus: 6,
    order: revealOrder(6),
    revealed: 12,
    phase: 'open',
    readSet: [],
    ready: Array<boolean>(12).fill(true),
    failed: Array<boolean>(12).fill(false),
    ...over,
  };
}
const use = (s: RitualState, t: Record<number, string> = {}) => {
  texts = Array.from({ length: 12 }, (_, i) => t[i] ?? null);
  current = { ritual: { reading: (i) => texts[i], retry: vi.fn(), markRead: vi.fn() }, state: s };
};

let root: Root;
let host: HTMLDivElement;
const show = (mode: 'visible' | 'hidden' = 'visible') =>
  act(async () =>
    root.render(
      <Activity mode={mode}>
        <EndPage />
      </Activity>,
    ),
  );
const text = () => host.textContent ?? '';
const button = (label: string) => [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(label))!;
const click = (el: Element) => act(async () => el.dispatchEvent(new MouseEvent('click', { bubbles: true })));
const preview = () =>
  [...host.querySelectorAll('p')].find((p) => p.textContent === 'ไพ่ 12 เรือน ของฉัน')!.parentElement!.textContent ?? '';

beforeEach(() => {
  replace.mockClear();
  renderShareImage.mockReset().mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
  saveImage.mockReset().mockResolvedValue(undefined);
  shareImage.mockReset().mockResolvedValue('shared');
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('who may see it', () => {
  it('sends the visitor to the spread while the cards are still turning', async () => {
    use(state({ phase: 'revealing', revealed: 5 }));
    await show();
    expect(replace).toHaveBeenCalledWith('/houses/spread');
  });
  it('stays while the ritual is open', async () => {
    use(state());
    await show();
    expect(replace).not.toHaveBeenCalled();
    expect(text()).toContain('ไพ่บอกทางไว้ให้แล้ว');
  });
});

describe('the contents', () => {
  it('has 12 links to the readings with the short names and card names', async () => {
    use(state());
    await show();
    const links = [...host.querySelectorAll<HTMLAnchorElement>('a[href^="/houses/reading/"]')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(Array.from({ length: 12 }, (_, i) => `/houses/reading/${i + 1}`));
    links.forEach((a, i) => {
      expect(a.textContent).toContain(HOUSE_SHORT[i]);
      expect(a.textContent).toContain(`ไพ่เทพ${i}`);
    });
  });
  it('has the closing line and the two ways out', async () => {
    use(state());
    await show();
    expect(text()).toContain('ขอบคุณไพ่และองค์เทพที่ชี้ทางให้ในวันนี้');
    expect(host.querySelector('a[href="/"]:not(nav a)')?.textContent).toBe('กลับหน้าแรก');
    expect([...host.querySelectorAll('a[href="/houses/spread"]')].some((a) => a.textContent === 'ดูไพ่ทั้ง 12 ใบ')).toBe(true);
  });
});

describe('the overview box', () => {
  it('shows the lead of house 12', async () => {
    use(state(), { 11: '<p class="lead">ภาพรวมของคุณดี</p><p>เนื้อหา</p>' });
    await show();
    expect(text()).toContain('ภาพรวมจากไพ่สรุปคำทำนาย');
    expect(text()).toContain('ภาพรวมของคุณดี');
  });
  it('is absent without a lead', async () => {
    use(state(), { 11: '<p>ไม่มีประโยคนำ</p>' });
    await show();
    expect(text()).not.toContain('ภาพรวมจากไพ่สรุปคำทำนาย');
  });
  it('is absent when the reading is not there yet or its lead is blank', async () => {
    use(state());
    await show();
    expect(text()).not.toContain('ภาพรวมจากไพ่สรุปคำทำนาย');
    use(state(), { 11: '<p class="lead">  </p>' });
    await show();
    expect(text()).not.toContain('ภาพรวมจากไพ่สรุปคำทำนาย');
  });
});

describe('the house name choice', () => {
  it('starts without the name, then shows it on request', async () => {
    use(state());
    await show();
    expect(button('ไม่บอกเรื่องที่ดู').getAttribute('aria-pressed')).toBe('true');
    expect(button('บอกชื่อเรือน').getAttribute('aria-pressed')).toBe('false');
    expect(preview()).not.toContain('เรือนความรัก');
    await click(button('บอกชื่อเรือน'));
    expect(button('บอกชื่อเรือน').getAttribute('aria-pressed')).toBe('true');
    expect(preview()).toContain('เรือนความรัก');
    await click(button('ไม่บอกเรื่องที่ดู'));
    expect(preview()).not.toContain('เรือนความรัก');
  });
  it('goes back to not telling after the page is hidden and shown again', async () => {
    use(state());
    await show();
    await click(button('บอกชื่อเรือน'));
    await show('hidden');
    await show('visible');
    expect(button('ไม่บอกเรื่องที่ดู').getAttribute('aria-pressed')).toBe('true');
    expect(preview()).not.toContain('เรือนความรัก');
  });
  it('keeps the lead out of the picture until the house name is shown, then quotes it', async () => {
    use(state(), { 6: '<p class="lead">รักคุณมาก</p>' });
    await show();
    expect(preview()).not.toContain('ไพ่บอกว่า');
    expect(preview()).not.toContain('รักคุณมาก');
    expect(preview()).toContain('ไพ่บอกทางไว้ให้แล้ว');
    await click(button('บอกชื่อเรือน'));
    expect(preview()).toContain('ไพ่บอกว่า');
    expect(preview()).toContain('รักคุณมาก');
    await click(button('ไม่บอกเรื่องที่ดู'));
    expect(preview()).not.toContain('รักคุณมาก');
  });
  it('shows no lead line with the house name when there is no real lead', async () => {
    use(state());
    await show();
    await click(button('บอกชื่อเรือน'));
    expect(preview()).not.toContain('ไพ่บอกว่า');
    expect(preview()).toContain('ไพ่บอกทางไว้ให้แล้ว');
  });
});

describe('saving and sharing', () => {
  it('renders the overview image and saves it', async () => {
    use(state(), { 6: '<p class="lead">รักคุณมาก</p>' });
    await show();
    await click(button('บันทึกภาพ'));
    expect(renderShareImage).toHaveBeenCalledTimes(1);
    const spec = renderShareImage.mock.calls[0][0];
    expect(spec.kind).toBe('overview');
    expect(spec.quote).toBe('ไพ่บอกทางไว้ให้แล้ว');
    expect(spec.houseLabel).toBeNull();
    expect(saveImage).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain('สร้างภาพไม่สำเร็จ');
  });
  it('shares through the share button', async () => {
    use(state());
    await show();
    await click(button('แชร์ให้เพื่อน'));
    expect(shareImage).toHaveBeenCalledTimes(1);
  });
  it('stays quiet when the pre-render fails, and says so only when a tap still gets no picture', async () => {
    use(state());
    renderShareImage.mockRejectedValue(new Error('canvas'));
    await show();
    expect(text()).not.toContain('สร้างภาพไม่สำเร็จ');
    await click(button('บันทึกภาพ'));
    expect(text()).toContain('สร้างภาพไม่สำเร็จ ลองอีกครั้ง');
    expect(saveImage).not.toHaveBeenCalled();
    renderShareImage.mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
    await click(button('บันทึกภาพ'));
    expect(text()).not.toContain('สร้างภาพไม่สำเร็จ');
    expect(saveImage).toHaveBeenCalledTimes(1);
  });
  it('retries once on a tap after a failed pre-render and then saves', async () => {
    use(state());
    renderShareImage.mockRejectedValueOnce(new Error('canvas'));
    await show();
    await click(button('บันทึกภาพ'));
    expect(renderShareImage).toHaveBeenCalledTimes(2);
    expect(saveImage).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain('สร้างภาพไม่สำเร็จ');
  });
});

describe('the picture is drawn ahead of the tap', () => {
  const deferred = () => {
    let resolve!: (b: Blob) => void;
    const promise = new Promise<Blob>((r) => (resolve = r));
    return { promise, resolve };
  };
  const png = (tag: string) => new Blob([tag], { type: 'image/png' });

  it('draws when shown and the tap shares that blob without drawing again', async () => {
    use(state());
    const ready = png('ready');
    renderShareImage.mockResolvedValue(ready);
    await show();
    expect(renderShareImage).toHaveBeenCalledTimes(1);
    await click(button('แชร์ให้เพื่อน'));
    expect(renderShareImage).toHaveBeenCalledTimes(1);
    expect(shareImage.mock.calls[0][0]).toBe(ready);
  });
  it('hands the blob over inside the click, before anything is awaited', async () => {
    use(state());
    renderShareImage.mockResolvedValue(png('ready'));
    await show();
    button('แชร์ให้เพื่อน').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(shareImage).toHaveBeenCalledTimes(1);
    await act(async () => {});
  });
  it('draws again with the new spec when the choice changes and drops the stale result', async () => {
    use(state());
    const first = deferred();
    const second = deferred();
    renderShareImage.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    await show();
    await click(button('บอกชื่อเรือน'));
    expect(renderShareImage).toHaveBeenCalledTimes(2);
    expect(renderShareImage.mock.calls[0][0].houseLabel).toBeNull();
    expect(renderShareImage.mock.calls[1][0].houseLabel).toBe('เรือนความรัก');
    const fresh = png('fresh');
    await act(async () => second.resolve(fresh));
    await act(async () => first.resolve(png('stale')));
    await click(button('บันทึกภาพ'));
    expect(saveImage.mock.calls[0][0]).toBe(fresh);
    expect(renderShareImage).toHaveBeenCalledTimes(2);
  });
  it('waits for the render in flight when tapped early, without starting another', async () => {
    use(state());
    const d = deferred();
    renderShareImage.mockReturnValueOnce(d.promise);
    await show();
    await click(button('บันทึกภาพ'));
    expect(saveImage).not.toHaveBeenCalled();
    expect(renderShareImage).toHaveBeenCalledTimes(1);
    const blob = png('late');
    await act(async () => d.resolve(blob));
    expect(saveImage.mock.calls[0][0]).toBe(blob);
    expect(renderShareImage).toHaveBeenCalledTimes(1);
  });
});

describe('leaving while a tap waits for the picture', () => {
  it('neither saves nor shares after the page was hidden, and the buttons work again when shown', async () => {
    use(state());
    let resolve!: (b: Blob) => void;
    renderShareImage.mockReturnValueOnce(new Promise<Blob>((r) => (resolve = r)));
    await show();
    await click(button('บันทึกภาพ'));
    expect(button('บันทึกภาพ').disabled).toBe(true);
    await show('hidden');
    await act(async () => resolve(new Blob(['late'], { type: 'image/png' })));
    await show('visible');
    expect(saveImage).not.toHaveBeenCalled();
    expect(shareImage).not.toHaveBeenCalled();
    expect(button('บันทึกภาพ').disabled).toBe(false);
    expect(button('แชร์ให้เพื่อน').disabled).toBe(false);
    expect(text()).not.toContain('สร้างภาพไม่สำเร็จ');
    await click(button('บันทึกภาพ'));
    expect(saveImage).toHaveBeenCalledTimes(1);
  });
  it('clears a shown error when the page is hidden and shown again', async () => {
    use(state());
    renderShareImage.mockRejectedValue(new Error('canvas'));
    await show();
    await click(button('บันทึกภาพ'));
    expect(text()).toContain('สร้างภาพไม่สำเร็จ');
    await show('hidden');
    await show('visible');
    expect(text()).not.toContain('สร้างภาพไม่สำเร็จ');
  });
});

describe('a card without a name', () => {
  it('does not print "undefined" in the contents', async () => {
    use(state({ cards: cards.map((c, i) => (i === 3 ? { _id: c._id } : c)) }));
    await show();
    expect(text()).not.toContain('undefined');
    expect(host.querySelector('a[href="/houses/reading/4"]')?.textContent).not.toContain('ไพ่');
  });
});
