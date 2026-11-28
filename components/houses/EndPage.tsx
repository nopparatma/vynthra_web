'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import FramedBox from '@/components/ui/FramedBox';
import HeroBand from '@/components/ui/HeroBand';
import SiteNav from '@/components/ui/SiteNav';
import { leadHtmlOf, leadTextOf } from '@/lib/house-lead';
import { HOUSE_COUNT } from '@/lib/ritual/constants';
import { HOUSE_SHORT } from '@/lib/ritual/houses';
import { overviewSpec } from '@/lib/share-image';
import styles from './EndPage.module.css';
import { useRequireRitual } from './RitualProvider';
import ShareCard from './ShareCard';
import { useShareImage } from './useShareImage';

const noSubscribe = () => () => {};
const currentHost = () => location.host;
const noHost = () => '';

/** The close of the reading: a blessing, the picture to keep, and the way back into any house. */
export default function EndPage() {
  const router = useRouter();
  const held = useRequireRitual();
  const [showHouse, setShowHouse] = useState(false);
  const host = useSyncExternalStore(noSubscribe, currentHost, noHost);

  const open = held !== null && held.state.phase === 'open';
  useEffect(() => {
    if (held && !open) router.replace('/houses/spread');
  }, [held, open, router]);

  const ritual = held?.ritual;
  const ready = held?.state.ready;
  const state = held?.state;
  // the readings arrive (or come back from the cache after a reload) one by one: read again when any does
  const leadOf = useCallback(
    (i: number) => (ritual ? leadTextOf(ritual.reading(i)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ritual, ready],
  );
  const overviewLead = useMemo(
    () => (ritual ? leadHtmlOf(ritual.reading(HOUSE_COUNT - 1)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ritual, ready],
  );

  const spec = state && open ? overviewSpec(state, leadOf, showHouse, host) : null;
  const { error, busy, run, reset } = useShareImage(spec);

  // Next hides a route with <Activity> instead of unmounting it: coming back must start clean
  useLayoutEffect(
    () => () => {
      setShowHouse(false);
      reset();
    },
    [reset],
  );

  if (!state || !open) return <main className={styles.page} />;

  const make = () => overviewSpec(state, leadOf, showHouse, location.host);

  return (
    <main className={styles.page}>
      <HeroBand>
        <SiteNav right={{ label: 'ไพ่ทั้ง 12 ใบ', href: '/houses/spread' }} />
        <header className={styles.head}>
          <h1 className={`foil ${styles.title}`}>ไพ่บอกทางไว้ให้แล้ว</h1>
          <p className={styles.blessing}>{'ที่เหลือคือก้าวเดินของคุณเอง\nขอให้พบแต่สิ่งดี ๆ ในทุกเรือนของชีวิต'}</p>
        </header>
      </HeroBand>

      <div className={styles.column}>
        {overviewLead && (
          <FramedBox className={styles.overview}>
            <p className={styles.overviewLabel}>ภาพรวมจากไพ่สรุปคำทำนาย</p>
            <p className={styles.overviewText} dangerouslySetInnerHTML={{ __html: overviewLead }} />
          </FramedBox>
        )}

        <section className={styles.keep}>
          <h2 className={`foil ${styles.heading}`}>เก็บไพ่ของคุณไว้</h2>
          <ShareCard
            spec={spec ?? make()}
            showHouse={showHouse}
            onShowHouse={setShowHouse}
            busy={busy}
            error={error}
            onSave={() => void run('save', 'vynthra-12-houses.png', make())}
            onShare={() => void run('share', 'vynthra-12-houses.png', make())}
          />
        </section>

        <FramedBox className={styles.contents}>
          <h2 className={`foil ${styles.contentsTitle}`}>ไพ่ 12 เรือน ของคุณ</h2>
          <ol className={styles.rows}>
            {HOUSE_SHORT.map((name, i) => (
              <li key={i}>
                <Link href={`/houses/reading/${i + 1}`} prefetch={false} className={styles.row}>
                  <span className={styles.num}>{i + 1}</span>
                  <span className={styles.rowText}>
                    <span className={styles.rowName}>{name}</span>
                    {state.cards[i]?.name?.th && <span className={styles.rowCard}>ไพ่{state.cards[i].name?.th}</span>}
                  </span>
                  <svg className={styles.chevron} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            ))}
          </ol>
        </FramedBox>

        <p className={styles.thanks}>ขอบคุณไพ่และองค์เทพที่ชี้ทางให้ในวันนี้</p>
        <div className={styles.exits}>
          <Link href="/" prefetch={false} className={styles.exit}>
            กลับหน้าแรก
          </Link>
          <Link href="/houses/spread" prefetch={false} className={styles.exit}>
            ดูไพ่ทั้ง 12 ใบ
          </Link>
        </div>
      </div>
    </main>
  );
}
