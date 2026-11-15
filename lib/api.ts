import { API_URL } from './env';
import type { Card, Position } from './types';

const TIMEOUT_MS = 150000;

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function request(path: string, init: RequestInit, fetchImpl: typeof fetch): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(`${API_URL}${path}`, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;
    if (name === 'TimeoutError' || name === 'AbortError') {
      throw new ApiError('timeout', 'The request timed out');
    }
    throw new ApiError('network', 'Network error');
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const err = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      err?.code || `http_${response.status}`,
      err?.message || `Request failed with status ${response.status}`,
      response.status,
    );
  }
  return body;
}

export async function getCards(fetchImpl: typeof fetch = fetch): Promise<Card[]> {
  return (await request('/v1/cards', {}, fetchImpl)) as Card[];
}

export async function getPositions(fetchImpl: typeof fetch = fetch): Promise<Position[]> {
  return (await request('/v1/positions', {}, fetchImpl)) as Position[];
}

/** A reading from the API. `mock` is true when the backend is in sample mode (GEMINI_MOCK). */
export interface PostedReading {
  html: string;
  mock: boolean;
}

export async function postStandardPrediction(
  cardId: string,
  positionId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PostedReading> {
  const body = (await request(
    '/v1/predictions',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'standard', cardId, positionId }),
    },
    fetchImpl,
  )) as { html?: string; mock?: boolean } | null;
  const html = body?.html;
  if (typeof html !== 'string' || html.trim() === '') {
    throw new ApiError('empty_reading', 'The reading came back empty');
  }
  return { html, mock: body?.mock === true };
}
