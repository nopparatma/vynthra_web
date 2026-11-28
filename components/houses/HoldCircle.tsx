'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import styles from './HoldCircle.module.css';

interface Props {
  /** 0..1 */
  progress: number;
  held: boolean;
  onPress(): void;
  onRelease(): void;
}

const R = 95;
const CIRCUMFERENCE = 2 * Math.PI * R;

/**
 * The circle to hold. One finger (or Space/Enter) at a time; onRelease fires once per press, whatever
 * ends it: pointerup, pointercancel, lostpointercapture, blur, or the page going to the background.
 */
export default function HoldCircle({ progress, held, onPress, onRelease }: Props) {
  const active = useRef<number | 'key' | null>(null);
  const handlers = useRef({ onPress, onRelease });
  useEffect(() => {
    handlers.current = { onPress, onRelease };
  });

  const press = (id: number | 'key') => {
    if (active.current !== null) return;
    active.current = id;
    handlers.current.onPress();
  };
  const release = (id?: number | 'key') => {
    if (active.current === null || (id !== undefined && id !== active.current)) return;
    active.current = null;
    handlers.current.onRelease();
  };

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') release();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Hidden by <Activity> mid-press: the release never arrives, so forget the press (the page resets itself)
  useLayoutEffect(
    () => () => {
      active.current = null;
    },
    [],
  );

  const shown = Math.min(1, Math.max(0, progress));
  const isHoldKey = (key: string) => key === ' ' || key === 'Enter';

  return (
    <button
      type="button"
      className={held ? `${styles.circle} ${styles.held}` : styles.circle}
      aria-label="แตะวงกลมค้างไว้"
      aria-pressed={held}
      data-progress={shown.toFixed(3)}
      onPointerDown={(e) => {
        e.preventDefault();
        if (active.current !== null) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // the pointer is already gone
        }
        press(e.pointerId);
      }}
      onPointerUp={(e) => release(e.pointerId)}
      onPointerCancel={(e) => release(e.pointerId)}
      onLostPointerCapture={(e) => release(e.pointerId)}
      onBlur={() => release()}
      onKeyDown={(e) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) press('key');
      }}
      onKeyUp={(e) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        release('key');
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className={styles.halo} aria-hidden="true" />
      <svg className={styles.svg} viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r={R} className={styles.track} />
        <circle
          cx="100"
          cy="100"
          r={R}
          className={styles.progress}
          transform="rotate(-90 100 100)"
          strokeDasharray={`${shown * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        />
        <circle cx="100" cy="100" r="80" className={styles.disc} />
        <g className={styles.eye} transform="translate(100 100)">
          <path d="M-34 0C-20 -19 -8 -25 0 -25S20 -19 34 0C20 19 8 25 0 25S-20 19 -34 0Z" />
          <circle r="11" />
          <circle r="3.5" className={styles.pupil} />
        </g>
      </svg>
    </button>
  );
}
