import { act, StrictMode, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newSnapshot } from '../lib/ritual/engine';
import { RITUAL_KEY } from '../lib/ritual/snapshot';

const cards = Array.from({ length: 12 }, (_, i) => ({ _id: `c${i}` }));
const positions = Array.from({ length: 12 }, (_, i) => ({ _id: `p${i}`, seq: i + 1 }));

const post = vi.fn((cardId: string, positionId: string) => new Promise<string>(() => void [cardId, positionId]));
const replace = vi.fn();

vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/api')>()),
  postStandardPrediction: (c: string, p: string) => post(c, p),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, back: vi.fn(), push: vi.fn() }) }));
vi.mock('@/components/data/DataProvider', () => ({ useLoadedAppData: () => ({ cards, positions }) }));

const { default: RitualProvider, useRitual, useRequireRitual } = await import('../components/houses/RitualProvider');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const probe: { api: ReturnType<typeof useRitual> | null } = { api: null };

function StartPage() {
  const api = useRitual();
  useEffect(() => {
    probe.api = api;
  });
  return null;
}
function ShownPage() {
  useRequireRitual();
  return null;
}

async function render(node: React.ReactNode) {
  await act(async () => {
    root.render(
      <StrictMode>
        <RitualProvider>{node}</RitualProvider>
      </StrictMode>,
    );
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 20));
  });
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  post.mockClear();
  replace.mockClear();
  probe.api = null;
  host = document.createElement('div');
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('RitualProvider', () => {
  const stored = () =>
    sessionStorage.setItem(RITUAL_KEY, JSON.stringify({ ...newSnapshot({ cards, positions }, null), revealed: 12, phase: 'open' }));

  it('holds a stored ritual on the start page without running it', async () => {
    stored();
    await render(<StartPage />);
    expect(probe.api?.ritual).not.toBeNull();
    expect(post).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem(RITUAL_KEY)!).revealed).toBe(12);
  });

  it('starts the stored ritual on a page that shows it', async () => {
    stored();
    await render(<ShownPage />);
    expect(post).toHaveBeenCalledTimes(12);
    expect(replace).not.toHaveBeenCalled();
  });

  it('beginNew starts the new draw itself', async () => {
    stored();
    await render(<StartPage />);
    await act(async () => probe.api!.beginNew(6));
    expect(post).toHaveBeenCalledTimes(12);
    const saved = JSON.parse(sessionStorage.getItem(RITUAL_KEY)!);
    expect(saved.focus).toBe(6);
    expect(saved.order[0]).toBe(6);
    expect(saved.revealed).toBe(1);
  });

  it('sends a shown page home when there is no ritual', async () => {
    await render(<ShownPage />);
    expect(replace).toHaveBeenCalledWith('/');
    expect(post).not.toHaveBeenCalled();
  });
});
