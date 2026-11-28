import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
const beginNew = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }) }));
vi.mock('@/components/houses/RitualProvider', () => ({ useRitual: () => ({ beginNew }) }));

const { default: FocusPage } = await import('../components/houses/FocusPage');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

const show = (mode: 'visible' | 'hidden') =>
  act(async () => {
    root.render(
      <Activity mode={mode}>
        <FocusPage />
      </Activity>,
    );
  });
const tick = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
const circle = () => [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.querySelector('svg'))!;
const progress = () =>
  Number(circle().querySelector('circle[stroke-dasharray]')!.getAttribute('stroke-dasharray')!.split(' ')[0]) / (2 * Math.PI * 95);
const text = () => host.textContent ?? '';
const chip = (label: string) => [...host.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')].find((b) => b.textContent === label)!;

function pointer(el: Element, type: string, id = 1) {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true }) as MouseEvent & { pointerId: number };
  Object.defineProperty(e, 'pointerId', { value: id });
  el.dispatchEvent(e);
}
const down = () => act(async () => pointer(circle(), 'pointerdown'));
const up = () => act(async () => pointer(circle(), 'pointerup'));

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
  vi.useFakeTimers();
  push.mockClear();
  beginNew.mockClear();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  setVisibility('visible');
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe('FocusPage', () => {
  it('names the circle by the heading above it', async () => {
    await show('visible');
    const id = circle().getAttribute('aria-labelledby')!;
    expect(circle().hasAttribute('aria-label')).toBe(false);
    expect(document.getElementById(id)?.textContent).toBe('เอานิ้วแตะวงกลมค้างไว้ อย่ายกออก');
  });
  it('can be held at once and finishes after 3 s in total, across a lift', async () => {
    await show('visible');
    expect(progress()).toBe(0);
    await down();
    await tick(1000);
    expect(text()).toContain('ไพ่กำลังรับคำอธิษฐาน');
    expect(text()).toContain('นิ่งไว้ อย่าเพิ่งยกนิ้ว');
    await up();
    const kept = progress();
    expect(kept).toBeGreaterThan(0.25);
    expect(kept).toBeLessThan(0.4);
    await tick(5000);
    expect(progress()).toBe(kept);
    expect(beginNew).not.toHaveBeenCalled();
    await down();
    await tick(2100);
    await act(async () => pointer(circle(), 'pointerup'));
    expect(beginNew).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/houses/spread');
    await tick(3000);
    expect(beginNew).toHaveBeenCalledTimes(1);
  });

  it('starts with no focus, or the house of the chosen topic', async () => {
    await show('visible');
    await down();
    await tick(3100);
    expect(beginNew).toHaveBeenCalledWith(null);

    beginNew.mockClear();
    await show('hidden');
    await show('visible');
    await act(async () => chip('ความรัก').click());
    await down();
    await tick(3100);
    expect(beginNew).toHaveBeenCalledTimes(1);
    expect(beginNew).toHaveBeenCalledWith(6);
  });

  it('shows which house opens first and drops the choice when the chip is tapped again', async () => {
    await show('visible');
    expect(text()).not.toContain('ไพ่จะเปิดเรือน');
    await act(async () => chip('ความรัก').click());
    expect(chip('ความรัก').getAttribute('aria-pressed')).toBe('true');
    expect(text()).toContain('ไพ่จะเปิดเรือนความรักให้คุณก่อน');
    await act(async () => chip('การเงิน').click());
    expect(chip('ความรัก').getAttribute('aria-pressed')).toBe('false');
    expect(text()).toContain('ไพ่จะเปิดเรือนการเงินให้คุณก่อน');
    await act(async () => chip('การเงิน').click());
    expect(chip('การเงิน').getAttribute('aria-pressed')).toBe('false');
    expect(text()).not.toContain('ไพ่จะเปิดเรือน');
    await down();
    await tick(3100);
    expect(beginNew).toHaveBeenCalledWith(null);
  });

  it('stops counting when the page is hidden behind another app, and when the pointer is cancelled', async () => {
    await show('visible');
    await down();
    await tick(1000);
    await act(async () => setVisibility('hidden'));
    const frozen = progress();
    await tick(5000);
    expect(progress()).toBe(frozen);
    expect(beginNew).not.toHaveBeenCalled();
    await act(async () => setVisibility('visible'));
    await tick(5000);
    expect(progress()).toBe(frozen);

    await down();
    await tick(500);
    await act(async () => pointer(circle(), 'pointercancel'));
    const afterCancel = progress();
    await tick(5000);
    expect(progress()).toBe(afterCancel);
    expect(beginNew).not.toHaveBeenCalled();
  });

  it('stops counting on lostpointercapture and blur', async () => {
    await show('visible');
    await down();
    await tick(300);
    await act(async () => pointer(circle(), 'lostpointercapture'));
    const a = progress();
    await tick(4000);
    expect(progress()).toBe(a);
    await down();
    await tick(300);
    await act(async () => circle().dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    const b = progress();
    expect(b).toBeGreaterThan(a);
    await tick(4000);
    expect(progress()).toBe(b);
    expect(beginNew).not.toHaveBeenCalled();
  });

  it('can be held with Space', async () => {
    await show('visible');
    await act(async () => {
      circle().dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    });
    await tick(3100);
    expect(beginNew).toHaveBeenCalledTimes(1);
  });

  it('starts clean when shown again: no progress and no chosen chip, even with the finger still down', async () => {
    await show('visible');
    await act(async () => chip('ความรัก').click());
    await down();
    await tick(1200);
    expect(progress()).toBeGreaterThan(0);
    await show('hidden');
    await tick(10_000);
    expect(beginNew).not.toHaveBeenCalled();
    await show('visible');
    expect(progress()).toBe(0);
    expect(host.querySelectorAll('button[aria-pressed="true"]').length).toBe(0);
    expect(text()).toContain('ตั้งจิตให้สงบ');
    expect(text()).not.toContain('ไพ่จะเปิดเรือน');
    await tick(5000);
    expect(progress()).toBe(0);

    await down();
    await tick(3100);
    expect(beginNew).toHaveBeenCalledTimes(1);
    await show('hidden');
    await show('visible');
    expect(progress()).toBe(0);
    await down();
    await tick(3100);
    expect(beginNew).toHaveBeenCalledTimes(2);
  });
});
