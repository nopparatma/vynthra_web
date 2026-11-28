'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { getCards, getPositions } from '@/lib/api';
import { APP_VERSION_LABEL } from '@/lib/env';
import { safeStore } from '@/lib/ritual/storage';
import type { Card, Position } from '@/lib/types';
import Splash from './Splash';

export interface AppData {
  cards: Card[];
  positions: Position[];
}

// Local until the splash is removed with the new home page.
const SPLASH_MIN_MS = 1500;
const SPLASH_SEEN_KEY = 'vynthra.splashSeen';

const DataContext = createContext<AppData | null>(null);

/** Cards and positions, loaded once per session. Only callable under `DataProvider`. */
export function useAppData(): AppData {
  const data = useContext(DataContext);
  if (!data) throw new Error('useAppData must be used under DataProvider');
  return data;
}

/**
 * Central data gate: shows the Splash until cards and positions are loaded
 * (and for at least SPLASH_MIN_MS the first time in a session), then renders children.
 */
export default function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (data) return;
    let cancelled = false;
    const store = safeStore(() => sessionStorage);
    const minMs = store.get(SPLASH_SEEN_KEY) ? 0 : SPLASH_MIN_MS;
    const started = Date.now();

    (async () => {
      try {
        const [cards, positions] = await Promise.all([getCards(), getPositions()]);
        const wait = minMs - (Date.now() - started);
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        if (cancelled) return;
        store.set(SPLASH_SEEN_KEY, '1');
        setData({ cards, positions });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attempt, data]);

  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };

  if (!data) {
    return <Splash status={failed ? 'error' : 'loading'} versionLabel={APP_VERSION_LABEL} onRetry={retry} />;
  }
  return <DataContext.Provider value={data}>{children}</DataContext.Provider>;
}
