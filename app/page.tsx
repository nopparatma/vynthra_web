import Link from 'next/link';
import LeaveRitual from '@/components/houses/LeaveRitual';
import Background from '@/components/ui/Background';
import Glass from '@/components/ui/Glass';
import { APP_VERSION_LABEL } from '@/lib/env';
import styles from './page.module.css';

/** The DataProvider gate renders the Splash instead of the page until data is loaded, so skip instant-navigation validation. */
export const instant = false;

const ITEMS = [
  { title: 'ไพ่ 12 เรือน', subtitle: 'ดูภาพรวมชีวิตครบ 12 ด้าน', href: '/houses' },
  { title: 'ไพ่ตอบคำถาม', subtitle: 'ตั้งคำถามและรับคำตอบจากไพ่ 3 ใบ', href: null },
  { title: 'ไพ่เสี่ยงทาย', subtitle: 'ทำนายโชคชะตาและสิ่งที่จะเกิดขึ้นในอนาคต', href: null },
  { title: 'ไพ่ทั้งหมด', subtitle: 'รายละเอียดของไพ่ทั้งหมดในสำรับ', href: null },
];

function Chevron() {
  return (
    <svg className={styles.chevron} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  return (
    <Background scrim={0}>
      <LeaveRitual />
      <main className={styles.page}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.logo} src="/images/vynthra_logo.png" width={236} height={236} alt="Vynthra" />
        <h1 className={styles.heading}>วันนี้อยากเปิดไพ่แบบไหน</h1>
        <div className={styles.gap} />
        <Glass padding="4px 20px" className={styles.glass}>
          <ul className={styles.menu}>
            {ITEMS.map((item) => {
              const body = (
                <>
                  <span className={styles.text}>
                    <span className={styles.title}>{item.title}</span>
                    <span className={styles.subtitle}>{item.subtitle}</span>
                  </span>
                  {item.href ? <Chevron /> : <span className={styles.soon}>เร็ว ๆ นี้</span>}
                </>
              );
              return (
                <li key={item.title} className={styles.item}>
                  {item.href ? (
                    <Link href={item.href} prefetch={false} className={styles.row}>
                      {body}
                    </Link>
                  ) : (
                    <div className={`${styles.row} ${styles.disabled}`} aria-disabled="true">
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Glass>
        <p className={styles.version}>{APP_VERSION_LABEL}</p>
      </main>
    </Background>
  );
}
