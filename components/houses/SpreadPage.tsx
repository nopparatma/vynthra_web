'use client';

import HeroBand from '@/components/ui/HeroBand';
import SiteNav from '@/components/ui/SiteNav';
import FocusCard from './FocusCard';
import HouseGrid from './HouseGrid';
import { useRequireRitual } from './RitualProvider';
import SpreadStatus from './SpreadStatus';
import styles from './SpreadPage.module.css';

/** The 12 cards turning over one by one; each can be read as soon as it is face up and its reading has come. */
export default function SpreadPage() {
  const held = useRequireRitual();
  if (!held) return <main className={styles.page} />;
  const { ritual, state } = held;
  const retry = (house: number) => ritual.retry(house);

  return (
    <main className={styles.page}>
      <HeroBand>
        <SiteNav right={{ label: 'ไพ่ 12 เรือน' }} />
        <h1 className={`foil ${styles.title}`}>
          ไพ่ 12 เรือน
          <br />
          ของคุณ
        </h1>
      </HeroBand>

      <div className={styles.column}>
        <div className={styles.boxes}>
          <SpreadStatus state={state} />
          <FocusCard state={state} onRetry={retry} />
        </div>
        <h2 className={styles.all}>ทั้ง 12 เรือน</h2>
        <HouseGrid state={state} onRetry={retry} />
      </div>
    </main>
  );
}
