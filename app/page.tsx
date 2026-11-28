import LeaveRitual from '@/components/houses/LeaveRitual';
import HouseWheel from '@/components/home/HouseWheel';
import CardFan from '@/components/ui/CardFan';
import FramedBox from '@/components/ui/FramedBox';
import GoldLink from '@/components/ui/GoldLink';
import HeroBand from '@/components/ui/HeroBand';
import { APP_VERSION_LABEL } from '@/lib/env';
import styles from './page.module.css';

/** Static text only: the page needs no API data, so it renders at once. */
export const instant = false;

export default function Home() {
  return (
    <>
      <LeaveRitual />
      <main className={styles.page}>
        <HeroBand>
          <div className={styles.hero}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.logo} src="/images/vynthra_logo.png" width={210} height={210} alt="Vynthra" />
          </div>
        </HeroBand>
        <div className={styles.column}>
          <FramedBox className={styles.card}>
            <div className={styles.fan}>
              <CardFan />
            </div>
            <h1 className={`foil ${styles.title}`}>ไพ่ 12 เรือน</h1>
            <p className={styles.subtitle}>ดูภาพรวมชีวิตครบ 12 ด้าน</p>
            <GoldLink href="/houses" arrow>
              เริ่มเปิดไพ่
            </GoldLink>
          </FramedBox>

          <h2 className={`foil ${styles.heading}`}>
            แต่ละเรือน
            <br />
            เล่าชีวิตหนึ่งด้าน
          </h2>
          <div className={styles.wheel}>
            <HouseWheel />
          </div>
          <p className={styles.about}>
            ไพ่ 12 ใบจะวางลง 12 เรือน แต่ละเรือนเล่าชีวิตของคุณหนึ่งด้าน ตั้งแต่วาสนา การเงิน ความรัก ไปจนถึงการงาน
          </p>
          <p className={styles.version}>{APP_VERSION_LABEL}</p>
        </div>
      </main>
    </>
  );
}
