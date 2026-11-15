import Background from '@/components/ui/Background';
import GoldButton from '@/components/ui/GoldButton';
import styles from './Splash.module.css';

interface Props {
  status: 'loading' | 'error';
  versionLabel: string;
  onRetry: () => void;
}

export default function Splash({ status, versionLabel, onRetry }: Props) {
  return (
    <Background image="eclipse" scrim={0}>
      <div className={styles.screen}>
        {/* the logo sits inside the dark disc of the eclipse */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.logo} src="/images/vynthra_logo.png" width={184} height={184} alt="Vynthra" />
        <div className={styles.status}>
          {status === 'loading' ? (
            <div className={styles.loading} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              <p className={styles.loadingText}>กำลังโหลดข้อมูล...</p>
            </div>
          ) : (
            <div className={styles.error} role="alert">
              <p className={styles.errorTitle}>เชื่อมต่อไม่สำเร็จ</p>
              <p className={styles.errorBody}>ตรวจสอบอินเทอร์เน็ต แล้วลองอีกครั้ง</p>
              <div className={styles.retry}>
                <GoldButton label="ลองอีกครั้ง" onPressed={onRetry} />
              </div>
            </div>
          )}
        </div>
        <p className={styles.version}>{versionLabel}</p>
      </div>
    </Background>
  );
}
