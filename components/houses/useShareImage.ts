'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { saveImage, shareImage } from '@/lib/share-file';
import { renderShareImage, type ShareSpec } from '@/lib/share-image';

export const SHARE_ERROR = 'สร้างภาพไม่สำเร็จ ลองอีกครั้ง';

interface Render {
  key: string;
  blob: Blob | null;
  failed: boolean;
  promise: Promise<Blob>;
}

export function useShareImage(spec: ShareSpec | null) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef<Render | null>(null);
  const working = useRef(false);
  const epoch = useRef(0);
  const key = spec ? JSON.stringify(spec) : null;

  const ensure = useCallback((s: ShareSpec): Render => {
    const k = JSON.stringify(s);
    const cur = latest.current;
    if (cur && cur.key === k && !cur.failed) return cur;
    const r: Render = { key: k, blob: null, failed: false, promise: Promise.resolve(new Blob()) };
    r.promise = renderShareImage(s).then(
      (blob) => {
        r.blob = blob;
        return blob;
      },
      (e: unknown) => {
        r.failed = true;
        throw e;
      },
    );
    r.promise.catch(() => {});
    latest.current = r;
    return r;
  }, []);

  useLayoutEffect(
    () => () => {
      epoch.current += 1;
      working.current = false;
      setBusy(false);
      setError(null);
    },
    [],
  );

  useEffect(() => {
    if (spec) ensure(spec);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ensure]);

  const run = useCallback(
    async (mode: 'save' | 'share', filename: string, s: ShareSpec) => {
      if (working.current) return;
      working.current = true;
      const mine = epoch.current;
      const stale = () => epoch.current !== mine;
      setError(null);
      try {
        let blob = ensure(s).blob;
        if (!blob) {
          setBusy(true);
          try {
            blob = await ensure(s).promise;
          } catch {
            if (stale()) return;
            blob = await ensure(s).promise;
          }
        }
        if (stale()) return;
        if (mode === 'save') await saveImage(blob, filename);
        else await shareImage(blob, filename);
      } catch {
        if (!stale()) setError(SHARE_ERROR);
      } finally {
        if (!stale()) {
          working.current = false;
          setBusy(false);
        }
      }
    },
    [ensure],
  );

  const reset = useCallback(() => setError(null), []);
  return { error, busy, run, reset };
}
