'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getCards, getPositions } from '@/lib/api';
import type { Card, Position } from '@/lib/types';
import styles from './DataGate.module.css';

export interface AppData {
  cards: Card[];
  positions: Position[];
}

type Status = 'loading' | 'ready' | 'error';

interface DataState {
  data: AppData | null;
  status: Status;
  retry: () => void;
}

const DataContext = createContext<DataState>({ data: null, status: 'loading', retry: () => {} });
/** Set only by `DataGate`, once the data is in. */
const LoadedContext = createContext<AppData | null>(null);

/** Cards and positions, or null while they have not arrived. */
export function useAppData(): AppData | null {
  return useContext(DataContext).data;
}

export function useAppDataStatus(): Status {
  return useContext(DataContext).status;
}

export function useRetryAppData(): () => void {
  return useContext(DataContext).retry;
}

/** The loaded data for pages rendered inside `DataGate`. Throws anywhere else. */
export function useLoadedAppData(): AppData {
  const data = useContext(LoadedContext);
  if (!data) throw new Error('useLoadedAppData must be used under DataGate');
  return data;
}

/**
 * Starts loading cards and positions as soon as it mounts and never blocks rendering:
 * pages that need the data wrap themselves in `DataGate`.
 */
export default function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (data) return;
    let cancelled = false;
    (async () => {
      try {
        const [cards, positions] = await Promise.all([getCards(), getPositions()]);
        if (!cancelled) setData({ cards, positions });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt, data]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  const status: Status = data ? 'ready' : failed ? 'error' : 'loading';
  return <DataContext.Provider value={{ data, status, retry }}>{children}</DataContext.Provider>;
}

/** Shows a loading line (or the error with a retry) until the data is in, then renders its children. */
export function DataGate({ children }: { children: React.ReactNode }) {
  const data = useAppData();
  const status = useAppDataStatus();
  const retry = useRetryAppData();

  if (data) return <LoadedContext.Provider value={data}>{children}</LoadedContext.Provider>;
  return (
    <div className={styles.gate}>
      {status === 'error' ? (
        <div role="alert" className={styles.error}>
          <p className={styles.title}>เชื่อมต่อไม่สำเร็จ</p>
          <p className={styles.body}>ตรวจสอบอินเทอร์เน็ต แล้วลองอีกครั้ง</p>
          <button type="button" className={styles.retry} onClick={retry}>
            ลองอีกครั้ง
          </button>
        </div>
      ) : (
        <div role="status" className={styles.loading}>
          <span className={styles.spinner} aria-hidden="true" />
          <p className={styles.body}>กำลังโหลดข้อมูล...</p>
        </div>
      )}
    </div>
  );
}
