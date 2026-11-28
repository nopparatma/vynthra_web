'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLoadedAppData } from '@/components/data/DataProvider';
import { postStandardPrediction } from '@/lib/api';
import { drawReading } from '@/lib/ritual/draw';
import { createRitual, newSnapshot, type Ritual, type RitualDeps, type RitualSnapshot, type RitualState } from '@/lib/ritual/engine';
import { fetchReadingWithRetry } from '@/lib/ritual/fetch-reading';
import { parseSnapshot, RITUAL_KEY } from '@/lib/ritual/snapshot';
import { safeStore } from '@/lib/ritual/storage';
import { setWakeLock } from '@/lib/wake-lock';

interface RitualContextValue {
  ritual: Ritual | null;
  restored: boolean;
  beginNew(focus: number | null): void;
  clear(): void;
}

const RitualContext = createContext<RitualContextValue | null>(null);

const session = safeStore(() => sessionStorage);
const readingCache = safeStore(() => localStorage);
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function depsFor(snapshot: RitualSnapshot): RitualDeps {
  return {
    fetchReading: (i, isCancelled) =>
      fetchReadingWithRetry(snapshot.cards[i]._id, snapshot.positions[i]._id, {
        post: postStandardPrediction,
        cache: readingCache,
        sleep,
        isCancelled,
      }),
    sleep,
    now: () => Date.now(),
    setAwake: setWakeLock,
    save: (s) => session.set(RITUAL_KEY, JSON.stringify(s)),
  };
}

const noop = () => () => {};

export default function RitualProvider({ children }: { children: React.ReactNode }) {
  const data = useLoadedAppData();
  const [{ ritual, restored }, setHeld] = useState<{ ritual: Ritual | null; restored: boolean }>({
    ritual: null,
    restored: false,
  });
  const engine = useRef<Ritual | null>(null);

  useEffect(() => {
    const snapshot = parseSnapshot(session.get(RITUAL_KEY));
    let r: Ritual | null = null;
    if (snapshot) {
      r = createRitual(snapshot, depsFor(snapshot));
      engine.current = r;
    } else {
      session.remove(RITUAL_KEY);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHeld({ ritual: r, restored: true });
    return () => {
      engine.current?.dispose();
      engine.current = null;
      setWakeLock(false);
    };
  }, []);

  const beginNew = useCallback((focus: number | null) => {
    engine.current?.dispose();
    const snapshot = newSnapshot(drawReading(data.cards, data.positions), focus);
    session.set(RITUAL_KEY, JSON.stringify(snapshot));
    const r = createRitual(snapshot, depsFor(snapshot));
    engine.current = r;
    setHeld({ ritual: r, restored: true });
    r.start();
  }, [data]);

  const clear = useCallback(() => {
    engine.current?.dispose();
    engine.current = null;
    session.remove(RITUAL_KEY);
    setHeld({ ritual: null, restored: true });
  }, []);

  const value = useMemo(() => ({ ritual, restored, beginNew, clear }), [ritual, restored, beginNew, clear]);
  return <RitualContext.Provider value={value}>{children}</RitualContext.Provider>;
}

function useRitualContext(): RitualContextValue {
  const ctx = useContext(RitualContext);
  if (!ctx) throw new Error('useRitual must be used under RitualProvider');
  return ctx;
}

function useRitualState(ritual: Ritual | null): RitualState | null {
  const subscribe = useMemo(() => (ritual ? (fn: () => void) => ritual.subscribe(fn) : noop), [ritual]);
  return useSyncExternalStore(
    subscribe,
    () => ritual?.getState() ?? null,
    () => null,
  );
}

export function useRitual(): { ritual: Ritual | null; state: RitualState | null; beginNew(focus: number | null): void; clear(): void } {
  const { ritual, beginNew, clear } = useRitualContext();
  const state = useRitualState(ritual);
  return { ritual, state, beginNew, clear };
}

export function useRequireRitual(): { ritual: Ritual; state: RitualState } | null {
  const { ritual, restored } = useRitualContext();
  const state = useRitualState(ritual);
  const router = useRouter();
  const missing = restored && !ritual;

  useEffect(() => {
    ritual?.start();
  }, [ritual]);

  useEffect(() => {
    if (missing) router.replace('/');
  }, [missing, router]);

  return ritual && state ? { ritual, state } : null;
}
