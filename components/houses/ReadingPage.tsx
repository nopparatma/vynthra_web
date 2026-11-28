'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import CardFace from '@/components/cards/CardFace';
import FramedBox from '@/components/ui/FramedBox';
import GoldButton from '@/components/ui/GoldButton';
import HeroBand from '@/components/ui/HeroBand';
import SiteNav from '@/components/ui/SiteNav';
import { splitLead } from '@/lib/reading-lead';
import { isRevealed } from '@/lib/ritual/engine';
import { HOUSE_ABOUT, HOUSE_SHORT, parseHouseNumber } from '@/lib/ritual/houses';
import { nextHouse, readCount } from '@/lib/ritual/view';
import { sanitizeReading } from '@/lib/sanitize';
import NextHouse from './NextHouse';
import styles from './ReadingPage.module.css';
import { useRequireRitual } from './RitualProvider';

const MEANING = 'ความหมายของไพ่';

interface Props {
  /** Makes the "บันทึกภาพไพ่ใบนี้" button appear. */
  onSaveImage?: (house: number) => void;
  /** Shown under that button when the image could not be made. */
  saveError?: string | null;
}

/** The reading of one house as an article: the head, what the card says, the card's own meaning, then the way on. */
export default function ReadingPage({ onSaveImage, saveError }: Props) {
  const router = useRouter();
  const { n } = useParams<{ n: string }>();
  const held = useRequireRitual();
  const i = parseHouseNumber(n ?? '');
  const open = held !== null && held.state.phase === 'open';
  const valid = i !== null && (held === null || (open && isRevealed(held.state, i)));

  useEffect(() => {
    if (!valid) router.replace('/houses/spread');
  }, [valid, router]);

  // a new house starts at the top
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [i]);

  const ritual = held?.ritual;
  const shown = valid && open && i !== null;
  // read after the state arrives: after a reload the text is null until the cache lookup resolves
  const text = shown && ritual ? ritual.reading(i) : null;
  const parts = useMemo(() => {
    if (text === null) return null;
    return splitLead(sanitizeReading(text));
  }, [text]);

  const readable = parts !== null;
  useEffect(() => {
    if (shown && readable && ritual) ritual.markRead(i);
  }, [shown, readable, ritual, i]);

  if (!held || !shown || i === null) return <main className={styles.page} />;

  const { state, ritual: r } = held;
  const card = state.cards[i];
  const fullName = state.positions[i]?.name?.th;
  const meaning = card.description?.find((d) => d.category?.th === MEANING)?.content?.th?.trim();
  const next = nextHouse(state, i);

  return (
    <main className={styles.page}>
      <HeroBand>
        <SiteNav right={{ label: 'ไพ่ทั้ง 12 ใบ', href: '/houses/spread' }} />
        <header className={styles.head}>
          {state.focus === i && <span className={styles.pill}>เรื่องในใจคุณ</span>}
          <p className={styles.of}>เรือนที่ {i + 1} จาก 12</p>
          <h1 className={`foil ${styles.title}`}>{HOUSE_SHORT[i]}</h1>
          <p className={styles.sub}>
            เรือน{fullName} {HOUSE_ABOUT[i]}
          </p>
          <div className={styles.card}>
            <CardFace card={card} radius={14} starSize={40} />
          </div>
          <p className={styles.cardName}>ไพ่{card.name?.th}</p>
        </header>
      </HeroBand>

      <div className={styles.column}>
        {parts?.lead && (
          <FramedBox className={styles.lead}>
            <p className={styles.leadLabel}>ไพ่บอกว่า</p>
            <p className={styles.leadText} dangerouslySetInnerHTML={{ __html: parts.lead }} />
          </FramedBox>
        )}

        <article className={styles.article}>
          {meaning && (
            <section className={styles.meaning}>
              <h2>{MEANING}</h2>
              <p>{meaning}</p>
            </section>
          )}
          {parts ? (
            <div className={styles.body} dangerouslySetInnerHTML={{ __html: parts.body }} />
          ) : state.failed[i] ? (
            <div className={styles.waiting} role="alert">
              การเชื่อมต่อขาดหายไป
              <div className={styles.retry}>
                <GoldButton onClick={() => r.retry(i)}>ลองอีกครั้ง</GoldButton>
              </div>
            </div>
          ) : (
            <div className={styles.waiting} role="status">
              กำลังอ่านไพ่ของคุณ
            </div>
          )}
        </article>

        <div className={styles.foot}>
          {onSaveImage && (
            <button type="button" className={`${styles.secondary} ${styles.gold}`} onClick={() => onSaveImage(i)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              บันทึกภาพไพ่ใบนี้
            </button>
          )}
          {onSaveImage && saveError && (
            <p className={styles.saveError} role="alert">
              {saveError}
            </p>
          )}
          {next.kind === 'house' ? (
            <NextHouse
              href={`/houses/reading/${next.index + 1}`}
              label="เรือนถัดไป"
              name={HOUSE_SHORT[next.index]}
              about={HOUSE_ABOUT[next.index]}
              card={state.cards[next.index]}
            />
          ) : next.kind === 'turning' ? (
            <NextHouse href="/houses/spread" label="เรือนถัดไป" name="ไพ่ใบถัดไปกำลังเปิด" />
          ) : (
            <NextHouse href="/houses/end" label="เรือนสุดท้าย" />
          )}
          <p className={styles.count}>อ่านแล้ว {readCount(state)} จาก 12 เรือน</p>
          <Link href="/houses/spread" prefetch={false} className={`${styles.secondary} ${styles.plain}`}>
            ดูไพ่ทั้ง 12 ใบ
          </Link>
        </div>
      </div>
    </main>
  );
}
