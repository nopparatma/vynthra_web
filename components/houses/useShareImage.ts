'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { saveImage, shareImage } from '@/lib/share-file';
import { renderShareImage, type ShareSpec } from '@/lib/share-image';

export const SHARE_ERROR = 'สร้างภาพไม่สำเร็จ ลองอีกครั้ง';

interface Render {
  key: string;
  blob: Blob | null;
  failed: boolean;
  promise: Promise<Blob>;
}

/**
 * The share picture, drawn ahead of the tap. `spec` is the picture on show (null: nothing to draw yet);
 * whenever it changes the picture is drawn again and only the latest result is kept. A tap uses the
 * ready picture inside the click itself (the share sheet needs the tap's user activation, which a
 * seconds-long canvas render would use up). A tap before it is ready waits for the render in flight.
 * A failed pre-render stays quiet; the message appears only when a tap still gets no picture.
 */
export function useShareImage(spec: ShareSpec | null) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef<Render | null>(null);
  const working = useRef(false);
  const alive = useRef(true);
  const key = spec ? JSON.stringify(spec) : null;

  /** The render for this spec: the one already made or in flight, else a new one (also after a failure). */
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

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (spec) ensure(spec);
    // draws again when the picture's content changes (key), not for each new object of the same content
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ensure]);

  const run = useCallback(
    async (mode: 'save' | 'share', filename: string, s: ShareSpec) => {
      if (working.current) return;
      working.current = true;
      setError(null);
      try {
        let blob = ensure(s).blob;
        if (!blob) {
          setBusy(true);
          try {
            blob = await ensure(s).promise;
          } catch {
            blob = await ensure(s).promise; // one more try before giving up
          }
        }
        // with a ready picture nothing above has awaited: the share sheet still has the tap's activation
        if (mode === 'save') await saveImage(blob, filename);
        else await shareImage(blob, filename);
      } catch {
        if (alive.current) setError(SHARE_ERROR);
      } finally {
        working.current = false;
        if (alive.current) setBusy(false);
      }
    },
    [ensure],
  );

  const reset = useCallback(() => setError(null), []);
  return { error, busy, run, reset };
}
