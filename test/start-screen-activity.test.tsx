import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// With cacheComponents Next hides a route with <Activity mode="hidden"> instead of unmounting it,
// so the start screen must start over (the 10 s read, a fresh hold) each time it is shown again.

const replace = vi.fn();
const beginNew = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, back: vi.fn(), push: vi.fn() }) }));
vi.mock('@/components/houses/RitualProvider', () => ({ useRitual: () => ({ beginNew }) }));
vi.mock('@/components/ui/useFitScale', () => ({ useFitScale: () => ({ ref: { current: null }, scale: 1 }) }));

const { default: StartScreen } = await import('../components/houses/StartScreen');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

const show = (mode: 'visible' | 'hidden') =>
  act(async () => {
    root.render(
      <Activity mode={mode}>
        <StartScreen />
      </Activity>,
    );
  });
const tick = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
const pad = () => host.querySelector<HTMLElement>('[aria-label="วางนิ้วโป้งซ้ายค้างไว้"]');
const text = () => host.textContent ?? '';

function pointer(el: HTMLElement, type: 'pointerdown' | 'pointerup') {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true }) as MouseEvent & { pointerId: number };
  Object.defineProperty(e, 'pointerId', { value: 1 });
  el.dispatchEvent(e);
}

/** Wait out the read, then hold one pad (a mouse: one pad is enough) for the full 3 s. */
async function readAndHold() {
  expect(text()).toContain('อ่านข้อความด้านบน แล้วเตรียมวางนิ้ว');
  expect(pad()).toBeNull();
  await tick(10_000);
  const el = pad();
  expect(el).not.toBeNull();
  await act(async () => pointer(el!, 'pointerdown'));
  await tick(1000);
  expect(text()).toContain('ไพ่กำลังรับคำอธิษฐาน');
  await tick(2500);
}

beforeEach(() => {
  vi.useFakeTimers();
  replace.mockClear();
  beginNew.mockClear();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe('StartScreen under Activity', () => {
  it('starts over at the 10 s read when shown again after a finished hold', async () => {
    await show('visible');
    await readAndHold();
    expect(beginNew).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/houses/spread');

    // the finger is still down when the route is hidden; the pointerup never reaches the page
    await show('hidden');
    await tick(20_000);
    await show('visible');

    expect(text()).toContain('ตั้งจิตให้สงบ');
    expect(text()).not.toContain('ไพ่กำลังรับคำอธิษฐาน');
    expect(text()).not.toContain('นิ่งไว้ อย่าเพิ่งยกนิ้ว');
    expect(host.querySelector('[class*="count"]')?.textContent).toBe('10');

    await readAndHold();
    expect(beginNew).toHaveBeenCalledTimes(2);
  });

  it('drops a hold in progress when hidden', async () => {
    await show('visible');
    await tick(10_000);
    await act(async () => pointer(pad()!, 'pointerdown'));
    await tick(1000);
    await show('hidden');
    await tick(5000);
    expect(beginNew).not.toHaveBeenCalled();
    await show('visible');
    expect(text()).toContain('ตั้งจิตให้สงบ');
    await tick(10_000);
    expect(text()).not.toContain('ไพ่กำลังรับคำอธิษฐาน');
    expect(beginNew).not.toHaveBeenCalled();
  });
});
