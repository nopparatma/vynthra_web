import { describe, expect, it, vi } from 'vitest';
import { API_URL } from '@/lib/env';
import { ApiError, getPositions, postStandardPrediction } from '@/lib/api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('postStandardPrediction', () => {
  it('posts the standard prediction request and returns html', async () => {
    const f = vi.fn().mockResolvedValue(jsonResponse({ html: '<p>x</p>' }));
    const reading = await postStandardPrediction('c1', 'p1', f as unknown as typeof fetch);
    expect(reading).toEqual({ html: '<p>x</p>', mock: false });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`${API_URL}/v1/predictions`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"type":"standard","cardId":"c1","positionId":"p1"}');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
  });

  it('reports a sample reading from the mock mode', async () => {
    const f = vi.fn().mockResolvedValue(jsonResponse({ html: '<p>x</p>', mock: true }));
    expect(await postStandardPrediction('c1', 'p1', f as unknown as typeof fetch)).toEqual({ html: '<p>x</p>', mock: true });
  });

  it('rejects with the backend error code on 429', async () => {
    const f = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: { code: 'rate_limited', message: 'slow down' } }, 429));
    await expect(postStandardPrediction('c1', 'p1', f as unknown as typeof fetch)).rejects.toMatchObject({
      name: 'ApiError',
      code: 'rate_limited',
      status: 429,
    });
  });

  it('rejects with empty_reading when html is empty', async () => {
    const f = vi.fn().mockResolvedValue(jsonResponse({ html: '' }));
    const err = await postStandardPrediction('c1', 'p1', f as unknown as typeof fetch).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('empty_reading');
  });

  it('rejects with http_<status> when the body is not JSON', async () => {
    const f = vi.fn().mockResolvedValue(new Response('<html>bad gateway</html>', { status: 502 }));
    await expect(postStandardPrediction('c1', 'p1', f as unknown as typeof fetch)).rejects.toMatchObject({
      code: 'http_502',
      status: 502,
    });
  });

  it('rejects with network when fetch throws TypeError', async () => {
    const f = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(postStandardPrediction('c1', 'p1', f as unknown as typeof fetch)).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('rejects with timeout when the request times out', async () => {
    const f = vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError'));
    await expect(postStandardPrediction('c1', 'p1', f as unknown as typeof fetch)).rejects.toMatchObject({
      code: 'timeout',
    });
  });
});

describe('getPositions', () => {
  it('returns positions in backend order', async () => {
    const list = [{ _id: 'b', seq: 2 }, { _id: 'a', seq: 1 }];
    const f = vi.fn().mockResolvedValue(jsonResponse(list));
    const result = await getPositions(f as unknown as typeof fetch);
    expect(result).toEqual(list);
    expect(f.mock.calls[0][0]).toBe(`${API_URL}/v1/positions`);
  });
});
