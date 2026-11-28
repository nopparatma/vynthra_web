import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveImage, shareImage } from '../lib/share-file';

const blob = new Blob(['x'], { type: 'image/png' });
let clicks: HTMLAnchorElement[] = [];

beforeEach(() => {
  clicks = [];
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicks.push(this);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (navigator as { share?: unknown }).share;
  delete (navigator as { canShare?: unknown }).canShare;
});

const setNav = (share?: unknown, canShare?: unknown) => {
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
};

describe('saveImage', () => {
  it('clicks a download link with the file name', async () => {
    await saveImage(blob, 'a.png');
    expect(clicks).toHaveLength(1);
    expect(clicks[0].download).toBe('a.png');
    expect(clicks[0].href).toContain('blob:x');
    expect(document.querySelector('a[download]')).toBeNull();
  });
});

describe('shareImage', () => {
  it('shares the file when the browser can', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setNav(share, vi.fn(() => true));
    await expect(shareImage(blob, 'a.png')).resolves.toBe('shared');
    const arg = share.mock.calls[0][0] as { files: File[] };
    expect(arg.files[0].name).toBe('a.png');
    expect(clicks).toHaveLength(0);
  });
  it('saves when there is no share', async () => {
    await expect(shareImage(blob, 'a.png')).resolves.toBe('saved');
    expect(clicks).toHaveLength(1);
  });
  it('saves when files cannot be shared', async () => {
    const share = vi.fn();
    setNav(share, vi.fn(() => false));
    await expect(shareImage(blob, 'a.png')).resolves.toBe('saved');
    expect(share).not.toHaveBeenCalled();
    expect(clicks).toHaveLength(1);
  });
  it('does not throw or download again when the person cancels', async () => {
    setNav(vi.fn().mockRejectedValue(new DOMException('cancel', 'AbortError')), vi.fn(() => true));
    await expect(shareImage(blob, 'a.png')).resolves.toBe('shared');
    expect(clicks).toHaveLength(0);
  });
  it('saves when sharing fails for another reason', async () => {
    setNav(vi.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')), vi.fn(() => true));
    await expect(shareImage(blob, 'a.png')).resolves.toBe('saved');
    expect(clicks).toHaveLength(1);
  });
});
