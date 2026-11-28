'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import CardFan from '@/components/ui/CardFan';
import HeroBand from '@/components/ui/HeroBand';
import SiteNav from '@/components/ui/SiteNav';
import { createHold, type Hold } from '@/lib/hold';
import { HOLD_MS } from '@/lib/ritual/constants';
import { HOUSE_SHORT, TOPICS } from '@/lib/ritual/houses';
import styles from './FocusPage.module.css';
import HoldCircle from './HoldCircle';
import { useRitual } from './RitualProvider';
import TopicChips from './TopicChips';

/** Before the cards: settle the mind, say what is on it, then hold the circle for HOLD_MS (in total). */
export default function FocusPage() {
  const router = useRouter();
  const { beginNew } = useRitual();

  const [focus, setFocus] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);

  const focusRef = useRef<number | null>(null);
  const hold = useRef<Hold | null>(null);
  const frame = useRef<number | null>(null);
  const done = useRef(false);
  if (hold.current === null) hold.current = createHold(HOLD_MS);

  const stopFrame = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    stopFrame();
    hold.current?.release(performance.now());
    setHeld(false);
    setProgress(1);
    try {
      navigator.vibrate?.(40);
    } catch {
      // ignore
    }
    beginNew(focusRef.current);
    router.push('/houses/spread');
  }, [beginNew, router, stopFrame]);

  const onPress = useCallback(() => {
    if (done.current || frame.current !== null) return;
    hold.current?.press(performance.now());
    setHeld(true);
    const tick = () => {
      const p = hold.current?.progress(performance.now()) ?? 0;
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

  const onRelease = useCallback(() => {
    if (done.current) return;
    stopFrame();
    const now = performance.now();
    hold.current?.release(now);
    setProgress(hold.current?.progress(now) ?? 0);
    setHeld(false);
  }, [stopFrame]);

  const choose = useCallback((house: number | null) => {
    focusRef.current = house;
    setFocus(house);
  }, []);

  // Next (cacheComponents) hides this route with <Activity> instead of unmounting it, also after the
  // push to the spread. Every visit must start clean, so hiding drops everything; a layout cleanup
  // runs before the hide, so the old state never shows again.
  useLayoutEffect(
    () => () => {
      stopFrame();
      hold.current?.reset();
      done.current = false;
      focusRef.current = null;
      setProgress(0);
      setHeld(false);
      setFocus(null);
    },
    [stopFrame],
  );

  // the rAF loop must not outlive an unmounted page
  useEffect(() => stopFrame, [stopFrame]);

  const topic = TOPICS.find((t) => t.house === focus);

  return (
    <main className={styles.page}>
      <HeroBand>
        <SiteNav right={{ label: 'ไพ่ 12 เรือน' }} />
        <div className={styles.fan}>
          <CardFan size="s" />
        </div>
      </HeroBand>

      <div className={styles.column}>
        <h1 className={`foil ${styles.title}`}>{held ? 'ไพ่กำลังรับคำอธิษฐาน' : 'ตั้งจิตให้สงบ'}</h1>
        <p className={styles.lead}>ตั้งนะโม 3 จบ แล้วอธิษฐานในใจ</p>
        <div className={styles.namo}>
          นะโม ตัสสะ ภะคะวะโต
          <br />
          อะระหะโต สัมมาสัมพุทธัสสะ
        </div>
        <p className={styles.hint}>ไม่ต้องรีบ พร้อมแล้วค่อยเลื่อนลง</p>

        <h2 className={styles.ask}>ตอนนี้ใจคุณอยู่กับเรื่องไหนที่สุด</h2>
        <TopicChips value={focus} onChange={choose} />
        <p className={styles.first} aria-live="polite">
          {topic ? `ไพ่จะเปิดเรือน${HOUSE_SHORT[topic.house]}ให้คุณก่อน` : ''}
        </p>

        <section className={styles.hold}>
          <h2 className={styles.holdTitle}>เอานิ้วแตะวงกลมค้างไว้ อย่ายกออก</h2>
          <HoldCircle progress={progress} held={held} onPress={onPress} onRelease={onRelease} />
          <p className={styles.status} aria-live="polite">
            {held ? 'นิ่งไว้ อย่าเพิ่งยกนิ้ว' : ''}
          </p>
          <p className={styles.note}>ค้างไว้จนวงทองเต็ม ราว 3 วินาที แล้วไพ่จะเริ่มวางเอง</p>
          <p className={styles.note}>นิ้วหลุดก็ไม่เป็นไร แตะต่อได้จากเดิม</p>
        </section>
      </div>
    </main>
  );
}
