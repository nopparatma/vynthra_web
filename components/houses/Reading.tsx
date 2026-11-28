'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import CardFace from '@/components/cards/CardFace';
import Background from '@/components/ui/Background';
import FootFade from '@/components/ui/FootFade';
import Glass from '@/components/ui/Glass';
import GoldButton from '@/components/ui/GoldButton';
import Header from '@/components/ui/Header';
import { isRevealed } from '@/lib/ritual/engine';
import { cameFromSpread } from '@/lib/ritual/nav';
import { HOUSE_ABOUT, parseHouseNumber } from '@/lib/ritual/houses';
import { sanitizeReading } from '@/lib/sanitize';
import Pager from './Pager';
import styles from './Reading.module.css';
import { useRequireRitual } from './RitualProvider';

/** The reading of one house: the head is drawn here; under the hairline is the HTML from the backend, styled by tag. */
export default function Reading() {
  const router = useRouter();
  const { n } = useParams<{ n: string }>();
  const held = useRequireRitual();
  const i = parseHouseNumber(n ?? '');
  const open = held !== null && held.state.phase === 'open';
  const valid = i !== null && (held === null || (open && isRevealed(held.state, i)));

  useEffect(() => {
    if (!valid) router.replace('/houses/spread');
  }, [valid, router]);

  const ritual = held?.ritual;
  const shown = valid && open && i !== null;
  useEffect(() => {
    if (shown && ritual) ritual.markRead(i);
  }, [shown, ritual, i]);

  // read after the state arrives: after a reload the text is null until the cache lookup resolves
  const text = shown && ritual ? ritual.reading(i) : null;
  const html = useMemo(() => (text !== null ? sanitizeReading(text) : null), [text]);

  const back = () => {
    if (cameFromSpread()) router.back();
    else router.replace('/houses/spread');
  };

  if (!held || !shown || i === null) {
    return <Background scrim={0.5} />;
  }
  const { cards, positions } = held.state;
  const card = cards[i];

  return (
    <Background scrim={0.5}>
      <div className={styles.page}>
        <Header title="คำทำนาย" onBack={back} />
        <main className={styles.scroll}>
          <Glass radius={24} padding="18px">
            <div className={styles.head}>
              <div className={styles.thumb}>
                <CardFace card={card} />
              </div>
              <div className={styles.headText}>
                <div className={styles.of}>เรือนที่ {i + 1} จาก 12</div>
                <h2 className={styles.house}>{positions[i]?.name?.th}</h2>
                <div className={styles.about}>{HOUSE_ABOUT[i]}</div>
                <div className={styles.cardName}>{card.name?.th}</div>
              </div>
            </div>
            <div className={styles.rule} />
            {html === null && held.state.failed[i] ? (
              // the reading could not be brought back (after a reload, cache miss and the refetch failed)
              <div className={styles.loading} role="alert">
                การเชื่อมต่อขาดหายไป
                <div className={styles.retry}>
                  <GoldButton onClick={() => held.ritual.retry(i)}>ลองอีกครั้ง</GoldButton>
                </div>
              </div>
            ) : html === null ? (
              <div className={styles.loading} role="status">
                กำลังอ่านไพ่ของคุณ
              </div>
            ) : (
              <div className={styles.body} dangerouslySetInnerHTML={{ __html: html }} />
            )}
          </Glass>
        </main>
      </div>
      <div className={styles.foot}>
        <div className={styles.footFade}>
          <FootFade height={196} />
        </div>
        <div className={styles.footBody}>
          <Pager
            index={i}
            positions={positions}
            onPrev={() => router.replace(`/houses/reading/${i}`)}
            onNext={() => router.replace(`/houses/reading/${i + 2}`)}
            onFinish={() => router.replace('/houses/end')}
          />
        </div>
      </div>
    </Background>
  );
}
