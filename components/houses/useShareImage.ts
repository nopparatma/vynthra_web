'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { saveImage, shareImage } from '@/lib/share-file';
import { renderShareImage, type ShareSpec } from '@/lib/share-image';

export const SHARE_ERROR = 'สร้างภาพไม่สำเร็จ ลองอีกครั้ง';

/** Draws the share picture on demand and saves or shares it; a failure is kept as a message to show. */
export function useShareImage() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = useCallback(async (mode: 'save' | 'share', spec: ShareSpec, filename: string) => {
    if (working.current) return;
    working.current = true;
    setError(null);
    setBusy(true);
    try {
      const blob = await renderShareImage(spec);
      if (mode === 'save') await saveImage(blob, filename);
      else await shareImage(blob, filename);
    } catch {
      if (alive.current) setError(SHARE_ERROR);
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }, []);

  const reset = useCallback(() => setError(null), []);
  return { error, busy, run, reset };
}
