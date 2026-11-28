'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import CardBack from '@/components/cards/CardBack';
import ThumbPad from '@/components/cards/ThumbPad';
import Background from '@/components/ui/Background';
import Header from '@/components/ui/Header';
import { useFitScale } from '@/components/ui/useFitScale';
import { HOLD_MS } from '@/lib/ritual/constants';
import { useRitual } from './RitualProvider';
import styles from './StartScreen.module.css';

// The old start screen keeps its forced read until it is replaced; the constant is gone from the engine.
const READ_SECONDS = 10;
const BOX_W = 440;
const BOX_H = 620;

/** Left, right, then the middle card on top: [rotation deg, dx]. */
const FAN: [number, number][] = [
  [-11, -74],
  [11, 74],
  [0, 0],
];

const coarse = () => {
  try {
    return window.matchMedia('(any-pointer: coarse)').matches;
  } catch {
    return false;
  }
};

/** Before the cards: read the words (READ_SECONDS), then hold both thumbs for HOLD_MS. */
export default function StartScreen() {
  const router = useRouter();
  const { beginNew } = useRitual();
  const { ref: fitRef, scale } = useFitScale(BOX_W, BOX_H);

  const [countdown, setCountdown] = useState(READ_SECONDS);
  const [progress, setProgress] = useState(0);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  const pressed = useRef({ left: false, right: false });
  const frame = useRef<number | null>(null);
  const done = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((n) => {
        if (n <= 1) clearInterval(timer);
        return Math.max(0, n - 1);
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const stopHold = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setProgress(0);
  }, []);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    try {
      navigator.vibrate?.(40);
    } catch {
      // ignore
    }
    beginNew(null);
    router.replace('/houses/spread');
  }, [beginNew, router]);

  const startHold = useCallback(() => {
    if (frame.current !== null || done.current) return;
    const started = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - started) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        frame.current = null;
        finish();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [finish]);

  // Next (cacheComponents) hides this route with <Activity> instead of unmounting it, also after the
  // replace to the spread. Every visit must start over at the read with a fresh hold, so hiding
  // drops everything; a layout cleanup runs before the hide, so the old state never shows again.
  useLayoutEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      done.current = false;
      pressed.current = { left: false, right: false };
      setCountdown(READ_SECONDS);
      setProgress(0);
      setLeft(false);
      setRight(false);
    },
    [],
  );

  const press = (isLeft: boolean, down: boolean) => {
    if (done.current) return;
    pressed.current[isLeft ? 'left' : 'right'] = down;
    if (isLeft) setLeft(down);
    else setRight(down);
    const { left: l, right: r } = pressed.current;
    // with a mouse two pads cannot be pressed at once, so one pad held is enough there
    if ((l && r) || (!coarse() && (l || r))) startHold();
    else stopHold(); // lifting a thumb starts the count again
  };

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace('/');
  };

  const reading = countdown > 0;
  const held = progress > 0;
  const secondsLeft = Math.min(3, Math.max(1, Math.ceil(3 - progress * 3)));

  return (
    <Background>
      <div className={styles.page}>
        <Header title="ไพ่ 12 เรือน" onBack={goBack} />

        <div ref={fitRef} className={styles.fit}>
          <div
            className={styles.box}
            style={{ transform: `scale(${scale ?? 1})`, visibility: scale === null ? 'hidden' : undefined }}
          >
            <div className={styles.fan} aria-hidden="true">
              <div className={held ? `${styles.glow} ${styles.glowOn}` : styles.glow} />
              {FAN.map(([rot, dx]) => (
                <div key={dx} className={styles.card} style={{ left: 105 + dx, transform: `rotate(${rot}deg)` }}>
                  <CardBack radius={14} />
                </div>
              ))}
            </div>
            <h2 className={styles.title}>{held ? 'ไพ่กำลังรับคำอธิษฐาน' : 'ตั้งจิตให้สงบ'}</h2>
            <p className={styles.body}>
              {held
                ? 'นึกถึงชีวิตของคุณในใจต่อไป ไพ่ 12 ใบจะเริ่มวางเมื่อครบเวลา'
                : 'ไพ่ 12 ใบจะวางลง 12 เรือน แต่ละเรือนเล่าชีวิตของคุณหนึ่งด้าน ตั้งแต่วาสนา การเงิน ความรัก ไปจนถึงการงาน'}
            </p>
          </div>
        </div>

        <div className={styles.foot}>
          <div className={reading ? `${styles.layer} ${styles.shown}` : styles.layer} aria-hidden={!reading}>
            <div className={styles.count}>{Math.max(1, countdown)}</div>
            <div className={styles.hint}>อ่านข้อความด้านบน แล้วเตรียมวางนิ้ว</div>
          </div>
          <div className={reading ? styles.layer : `${styles.layer} ${styles.shown}`} aria-hidden={reading}>
            {!reading && (
              <div className={styles.pads}>
                <ThumbPad progress={left ? progress : 0} side="ซ้าย" onHold={(d) => press(true, d)} />
                <div className={styles.middle} aria-live={held ? 'polite' : undefined}>
                  {held ? (
                    <>
                      <div className={styles.count}>{secondsLeft}</div>
                      <div className={styles.hint}>นิ่งไว้ อย่าเพิ่งยกนิ้ว</div>
                    </>
                  ) : (
                    <div className={styles.prompt}>
                      วางนิ้วโป้งสองข้าง
                      <br />
                      ค้างไว้ 3 วินาที
                    </div>
                  )}
                </div>
                <ThumbPad progress={right ? progress : 0} side="ขวา" onHold={(d) => press(false, d)} />
              </div>
            )}
          </div>
        </div>
      </div>
    </Background>
  );
}
