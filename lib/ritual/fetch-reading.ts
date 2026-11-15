import { ApiError, type PostedReading } from '../api';
import { BUSY_DELAY_MS, BUSY_RETRIES, RETRY_DELAYS_MS } from './constants';
import type { KeyValueStore } from './storage';

export interface Sleep {
  (ms: number): Promise<void>;
}

export class ReadingFailed extends Error {
  constructor(message = 'The reading could not be fetched') {
    super(message);
    this.name = 'ReadingFailed';
  }
}

export interface FetchReadingDeps {
  /** A plain string is treated as a real (cacheable) reading. */
  post: (cardId: string, positionId: string) => Promise<PostedReading | string>;
  cache: KeyValueStore;
  sleep: Sleep;
  isCancelled: () => boolean;
}

/**
 * Same order as the Flutter app: a busy server (rate_limited) gets up to BUSY_RETRIES
 * waits of BUSY_DELAY_MS; any other error gets RETRY_DELAYS_MS retries; then it fails.
 */
export async function fetchReadingWithRetry(
  cardId: string,
  positionId: string,
  deps: FetchReadingDeps,
): Promise<string> {
  const key = `${cardId}_${positionId}`;
  const cached = deps.cache.get(key);
  if (cached) return cached;

  let attempt = 0;
  let busy = 0;
  while (!deps.isCancelled()) {
    try {
      const posted = await deps.post(cardId, positionId);
      const { html, mock } = typeof posted === 'string' ? { html: posted, mock: false } : posted;
      // sample readings must not outlive the sample mode, so they are never cached
      if (!mock) deps.cache.set(key, html);
      return html;
    } catch (error) {
      if (deps.isCancelled()) break;
      if (error instanceof ApiError && error.code === 'rate_limited' && busy < BUSY_RETRIES) {
        busy++;
        await deps.sleep(BUSY_DELAY_MS);
        continue;
      }
      if (attempt < RETRY_DELAYS_MS.length) {
        await deps.sleep(RETRY_DELAYS_MS[attempt++]);
        continue;
      }
      throw new ReadingFailed();
    }
  }
  throw new ReadingFailed('Cancelled');
}
