import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newSnapshot, type Ritual, type RitualState } from '../lib/ritual/engine';

const cards = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}`, name: { th: `ไพ่${i}` } }));
const positions = Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}`, seq: i + 1, name: { th: `เรือน${i}` } }));

const start = vi.fn();
const retry = vi.fn();
const ritual = { start, retry, markRead: vi.fn(), reading: () => null } as unknown as Ritual;
const held: { current: { ritual: Ritual; state: RitualState } } = { current: null! };

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), back: vi.fn(), push: vi.fn() }),
  useParams: () => ({ n: '3' }),
}));
vi.mock('@/components/houses/RitualProvider', () => ({ useRequireRitual: () => held.current }));

const { default: Reading } = await import('../components/houses/Reading');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

const render = (failed: boolean) =>
  act(async () => {
    const f = Array(12).fill(false);
    f[2] = failed;
    held.current = {
      ritual,
      state: { ...newSnapshot({ cards, positions }, null), revealed: 12, phase: 'open', ready: Array(12).fill(false), failed: f },
    };
    root.render(<Reading />);
  });

beforeEach(() => {
  start.mockClear();
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
});

describe('Reading without its text', () => {
  it('shows the loading line while the reading is on its way', async () => {
    await render(false);
    expect(host.textContent).toContain('กำลังอ่านไพ่ของคุณ');
    expect(host.textContent).not.toContain('ลองอีกครั้ง');
  });

  it('offers to try again when bringing the reading back failed, and the button retries that house', async () => {
    await render(true);
    expect(host.textContent).not.toContain('กำลังอ่านไพ่ของคุณ');
    const button = [...host.querySelectorAll('button')].find((b) => b.textContent === 'ลองอีกครั้ง');
    expect(button).toBeDefined();
    await act(async () => button!.click());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledWith(2);
  });
});
