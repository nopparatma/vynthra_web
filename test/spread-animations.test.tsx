import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newSnapshot, type Ritual, type RitualState } from '../lib/ritual/engine';
import { cameFromSpread, markFromSpread } from '../lib/ritual/nav';

const cards = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}`, name: { th: `ไพ่${i}` } }));
const positions = Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}`, seq: i + 1, name: { th: `เรือน${i}` } }));

const ritual = { tapCard: vi.fn(), resume: vi.fn() } as unknown as Ritual;
const held: { current: { ritual: Ritual; state: RitualState } } = { current: null! };

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), back: vi.fn(), push: vi.fn() }) }));
vi.mock('@/components/houses/RitualProvider', () => ({
  useRequireRitual: () => held.current,
  useRitual: () => ({ clear: vi.fn() }),
}));
vi.mock('@/components/ui/useFitScale', () => ({ useFitScale: () => ({ ref: { current: null }, scale: 1 }) }));

const { default: Spread } = await import('../components/houses/Spread');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

function stateOf(patch: Partial<RitualState>): RitualState {
  return {
    ...newSnapshot({ cards, positions }),
    ready: Array(12).fill(true),
    failed: Array(12).fill(false),
    ...patch,
  };
}
const render = (patch: Partial<RitualState>, mode: 'visible' | 'hidden' = 'visible') =>
  act(async () => {
    held.current = { ritual, state: stateOf(patch) };
    root.render(
      <Activity mode={mode}>
        <Spread />
      </Activity>,
    );
  });
/** The face-up card of house i (a button once turned). */
const face = (i: number) => host.querySelector<HTMLElement>(`button[aria-label^="เรือนเรือน${i} "]`);
const turned = (el: Element | null) => (el?.className ?? '').includes('turned');
// jsdom has no AnimationEvent, so React listens for the prefixed name there (as in old WebKit)
const ANIMATION_END = 'AnimationEvent' in window ? 'animationend' : 'webkitAnimationEnd';
const ended = (el: Element) =>
  act(async () => {
    el.dispatchEvent(new Event(ANIMATION_END, { bubbles: true }));
  });

beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('Spread board animations', () => {
  it('does not turn a chosen card again when the choice moves on', async () => {
    // a fresh ritual: the board first sees no card down, then all twelve turned
    await render({ phase: 'dealing', placed: 0, revealed: 0 });
    await render({ phase: 'open', placed: 12, revealed: 12 });
    expect(turned(face(2))).toBe(true);
    for (let i = 0; i < 12; i++) await ended(face(i)!);
    expect(turned(face(2))).toBe(false);

    await render({ phase: 'open', placed: 12, revealed: 12, selected: 2 });
    expect(face(2)).toBeNull(); // the chosen card's house shows the dashed place
    await render({ phase: 'open', placed: 12, revealed: 12, selected: 5 });
    expect(face(2)).not.toBeNull();
    expect(turned(face(2))).toBe(false);
  });

  it('only turns the cards turned while the page is open; a reload shows them in place', async () => {
    await render({ phase: 'revealing', placed: 12, revealed: 4 });
    expect(turned(face(3))).toBe(false);
    await render({ phase: 'revealing', placed: 12, revealed: 5 });
    expect(turned(face(4))).toBe(true);
  });

  it('does not deal or turn the cards again when Activity shows the page again', async () => {
    await render({ phase: 'dealing', placed: 0, revealed: 0 });
    await render({ phase: 'open', placed: 12, revealed: 12 });
    for (let i = 0; i < 12; i++) await ended(face(i)!);
    await render({ phase: 'open', placed: 12, revealed: 12 }, 'hidden');
    await render({ phase: 'open', placed: 12, revealed: 12 }, 'visible');
    for (let i = 0; i < 12; i++) expect(turned(face(i))).toBe(false);
  });

  it('raises a chosen card once per choice, not again when the page is shown again', async () => {
    const open = { phase: 'open' as const, placed: 12, revealed: 12 };
    const raised = () => host.querySelector<HTMLElement>('button[aria-label="ไพ่ไพ่2"]');
    const rising = () => (raised()?.className ?? '').includes('rise');
    await render({ ...open, selected: 2 });
    expect(rising()).toBe(true);
    await ended(raised()!);
    expect(rising()).toBe(false);
    await render({ ...open, selected: 2 }, 'hidden');
    await render({ ...open, selected: 2 }, 'visible');
    expect(rising()).toBe(false);
    await render({ ...open, selected: null });
    await render({ ...open, selected: 2 });
    expect(rising()).toBe(true);
  });

  it('clears the "reading above the spread" flag each time the spread is shown', async () => {
    await render({ phase: 'open', placed: 12, revealed: 12 });
    markFromSpread();
    await render({ phase: 'open', placed: 12, revealed: 12 }, 'hidden');
    expect(cameFromSpread()).toBe(true);
    await render({ phase: 'open', placed: 12, revealed: 12 }, 'visible');
    expect(cameFromSpread()).toBe(false);
  });
});
