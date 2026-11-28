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
  post: (cardId: string, positionId: string) => Promise<PostedReading | string>;
  cache: KeyValueStore;
  sleep: Sleep;
  isCancelled: () => boolean;
}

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
