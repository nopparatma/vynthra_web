import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import CardFace from '../components/cards/CardFace';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

it('shows the card name under the star when the card has no picture', async () => {
  await act(async () => root.render(<CardFace card={{ _id: 'c', name: { th: 'ขงเบ้ง' } }} />));
  const face = host.querySelector('[role="img"]')!;
  expect(face.getAttribute('aria-label')).toBe('ขงเบ้ง');
  expect(face.querySelector('svg')).not.toBeNull();
  expect(face.textContent).toBe('ขงเบ้ง');
});

it('shows the name when the picture fails to load', async () => {
  await act(async () => root.render(<CardFace card={{ _id: 'c', name: { th: 'ขงเบ้ง' }, imageUrl: 'https://img.test/x.png' }} />));
  const img = host.querySelector('img')!;
  expect(img.getAttribute('alt')).toBe('ขงเบ้ง');
  await act(async () => img.dispatchEvent(new Event('error')));
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelector('[role="img"]')?.textContent).toBe('ขงเบ้ง');
});

it('draws no name text when the card has none', async () => {
  await act(async () => root.render(<CardFace card={{ _id: 'c' }} />));
  expect(host.querySelector('[role="img"]')?.textContent).toBe('');
});
