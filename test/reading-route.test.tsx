import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RitualState } from '../lib/ritual/engine';
import { revealOrder } from '../lib/ritual/houses';

const renderShareImage = vi.fn();
const saveImage = vi.fn();
let current: { ritual: { reading: (i: number) => string | null; retry: () => void; markRead: () => void }; state: RitualState };

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn() }),
  useParams: () => ({ n: '%%drp:n:8cf35460c85f8%%' }),
  usePathname: () => '/houses/reading/3',
}));
vi.mock('@/components/houses/RitualProvider', () => ({
  useRequireRitual: () => current,
  useRitual: () => ({ ritual: current.ritual, state: current.state }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock('@/lib/share-image', async (orig) => ({ ...(await orig<typeof import('../lib/share-image')>()), renderShareImage }));
vi.mock('@/lib/share-file', () => ({ saveImage, shareImage: vi.fn() }));

const { default: ReadingRoute } = await import('../components/houses/ReadingRoute');
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  renderShareImage.mockReset();
  saveImage.mockReset().mockResolvedValue(undefined);
  const cards = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}`, name: { th: `เทพ${i}` } }));
  current = {
    ritual: { reading: (i) => (i === 2 ? '<p class="lead">ใบนี้ดี</p><p>เนื้อ</p>' : null), retry: vi.fn(), markRead: vi.fn() },
    state: {
      cards,
      positions: cards.map((_, i) => ({ _id: `p${i}` })),
      focus: 2,
      order: revealOrder(2),
      revealed: 12,
      phase: 'open',
      readSet: [],
      ready: Array<boolean>(12).fill(true),
      failed: Array<boolean>(12).fill(false),
    },
  };
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await act(async () => root.unmount());
  host.remove();
});

const press = async () => {
  await act(async () => root.render(<ReadingRoute />));
  const b = [...host.querySelectorAll('button')].find((x) => x.textContent?.includes('บันทึกภาพไพ่ใบนี้'))!;
  await act(async () => b.dispatchEvent(new MouseEvent('click', { bubbles: true })));
};

it('saves a single-card picture of this house with its lead and no house name', async () => {
  renderShareImage.mockResolvedValue(new Blob(['x']));
  await press();
  const spec = renderShareImage.mock.calls[0][0];
  expect(spec).toMatchObject({ kind: 'single', quote: 'ใบนี้ดี', houseLabel: null });
  expect(spec.cards[0].name).toBe('เทพ2');
  expect(saveImage).toHaveBeenCalledWith(expect.any(Blob), 'vynthra-card.png');
});

it('shows the error under the button when the picture fails', async () => {
  renderShareImage.mockRejectedValue(new Error('x'));
  await press();
  expect(host.textContent).toContain('สร้างภาพไม่สำเร็จ ลองอีกครั้ง');
});

it('draws the picture once the reading is ready and saves that one on the tap', async () => {
  const blob = new Blob(['x']);
  renderShareImage.mockResolvedValue(blob);
  await act(async () => root.render(<ReadingRoute />));
  expect(renderShareImage).toHaveBeenCalledTimes(1);
  const b = [...host.querySelectorAll('button')].find((x) => x.textContent?.includes('บันทึกภาพไพ่ใบนี้'))!;
  await act(async () => b.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(renderShareImage).toHaveBeenCalledTimes(1);
  expect(saveImage.mock.calls[0][0]).toBe(blob);
});

it('does not draw ahead while the reading is not ready', async () => {
  current.state = { ...current.state, ready: Array<boolean>(12).fill(false) };
  await act(async () => root.render(<ReadingRoute />));
  expect(renderShareImage).not.toHaveBeenCalled();
});

it('draws the picture for a face-up house while other cards are still turning', async () => {
  renderShareImage.mockResolvedValue(new Blob(['x']));
  current.state = { ...current.state, phase: 'revealing', revealed: 6 };
  await act(async () => root.render(<ReadingRoute />));
  expect(renderShareImage).toHaveBeenCalledTimes(1);
});

const showIn = (mode: 'visible' | 'hidden') =>
  act(async () =>
    root.render(
      <Activity mode={mode}>
        <ReadingRoute />
      </Activity>,
    ),
  );
const saveButton = () => [...host.querySelectorAll('button')].find((x) => x.textContent?.includes('บันทึกภาพไพ่ใบนี้'))!;

it('drops a tap that was waiting when the page was hidden and leaves the button usable', async () => {
  let resolve!: (b: Blob) => void;
  renderShareImage.mockReturnValueOnce(new Promise<Blob>((r) => (resolve = r)));
  await showIn('visible');
  await act(async () => saveButton().dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await showIn('hidden');
  await act(async () => resolve(new Blob(['late'])));
  await showIn('visible');
  expect(saveImage).not.toHaveBeenCalled();
  expect(saveButton().hasAttribute('disabled')).toBe(false);
  expect(host.textContent).not.toContain('สร้างภาพไม่สำเร็จ');
});

it('clears the error when the page is hidden and shown again', async () => {
  renderShareImage.mockRejectedValue(new Error('x'));
  await showIn('visible');
  await act(async () => saveButton().dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(host.textContent).toContain('สร้างภาพไม่สำเร็จ ลองอีกครั้ง');
  await showIn('hidden');
  await showIn('visible');
  expect(host.textContent).not.toContain('สร้างภาพไม่สำเร็จ');
});
