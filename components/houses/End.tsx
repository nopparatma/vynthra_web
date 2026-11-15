'use client';

import { useRouter } from 'next/navigation';
import Background from '@/components/ui/Background';
import GlassPair from '@/components/ui/GlassPair';
import { useRequireRitual, useRitual } from './RitualProvider';
import styles from './End.module.css';

/** The close of the reading: the eclipse that opened the app, and a blessing. */
export default function End() {
  const router = useRouter();
  const held = useRequireRitual();
  const { clear } = useRitual();

  if (!held) return <Background image="eclipse" scrim={0} />;

  return (
    <Background image="eclipse" scrim={0}>
      <main className={styles.page}>
        <div className={styles.spaceTop} />
        <h1 className={styles.title}>ไพ่บอกทางไว้ให้แล้ว</h1>
        <p className={styles.body}>{'ที่เหลือคือก้าวเดินของคุณเอง\nขอให้พบแต่สิ่งดี ๆ ในทุกเรือนของชีวิต'}</p>
        <div className={styles.spaceBottom} />
        <div className={styles.actions}>
          <GlassPair
            left="ดูวงไพ่อีกครั้ง"
            right="กลับหน้าแรก"
            onLeft={() => router.replace('/houses/spread')}
            onRight={() => {
              clear();
              router.replace('/');
            }}
          />
        </div>
      </main>
    </Background>
  );
}
