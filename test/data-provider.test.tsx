import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getCards = vi.fn();
const getPositions = vi.fn();
vi.mock('@/lib/api', () => ({ getCards: () => getCards(), getPositions: () => getPositions() }));

const { default: DataProvider, DataGate, useAppData, useAppDataStatus } = await import('../components/data/DataProvider');

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

function Probe() {
  const data = useAppData();
  const status = useAppDataStatus();
  return <p id="probe">{`${status}:${data ? data.cards.length : 'none'}`}</p>;
}

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

beforeEach(() => {
  getCards.mockReset();
  getPositions.mockReset();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe('DataProvider', () => {
  it('renders children at once, before the data arrives', async () => {
    getCards.mockReturnValue(new Promise(() => {}));
    getPositions.mockReturnValue(new Promise(() => {}));
    await act(async () => {
      root.render(<DataProvider><Probe /></DataProvider>);
    });
    expect(host.querySelector('#probe')?.textContent).toBe('loading:none');
  });

  it('DataGate waits with a loading line, then shows its children', async () => {
    let resolveCards!: (v: unknown[]) => void;
    getCards.mockReturnValue(new Promise((r) => { resolveCards = r; }));
    getPositions.mockResolvedValue([{ _id: 'p' }]);
    await act(async () => {
      root.render(<DataProvider><DataGate><Probe /></DataGate></DataProvider>);
    });
    expect(host.textContent).toContain('กำลังโหลดข้อมูล...');
    expect(host.querySelector('#probe')).toBeNull();
    resolveCards([{ _id: 'c' }, { _id: 'd' }]);
    await flush();
    expect(host.textContent).not.toContain('กำลังโหลดข้อมูล...');
    expect(host.querySelector('#probe')?.textContent).toBe('ready:2');
  });

  it('shows the error and reloads on retry', async () => {
    getCards.mockRejectedValueOnce(new Error('down'));
    getPositions.mockResolvedValue([{ _id: 'p' }]);
    await act(async () => {
      root.render(<DataProvider><DataGate><Probe /></DataGate></DataProvider>);
    });
    await flush();
    expect(host.textContent).toContain('เชื่อมต่อไม่สำเร็จ');
    getCards.mockResolvedValue([{ _id: 'c' }]);
    const retry = [...host.querySelectorAll('button')].find((b) => b.textContent === 'ลองอีกครั้ง');
    expect(retry).toBeTruthy();
    await act(async () => { retry!.click(); });
    await flush();
    expect(host.querySelector('#probe')?.textContent).toBe('ready:1');
  });
});
