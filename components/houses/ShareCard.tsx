import CardFace from '@/components/cards/CardFace';
import { hasLead, type ShareSpec } from '@/lib/share-image';
import styles from './ShareCard.module.css';

interface Props {
  spec: ShareSpec;
  showHouse: boolean;
  onShowHouse(show: boolean): void;
  busy: boolean;
  error: string | null;
  onSave(): void;
  onShare(): void;
}

const icon = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The picture to keep, as a 9:16 preview, with the choice of telling the house and the buttons that save or share it. */
export default function ShareCard({ spec, showHouse, onShowHouse, busy, error, onSave, onShare }: Props) {
  const [centre, left, right] = spec.cards;
  return (
    <div className={styles.wrap}>
      <div className={styles.preview} data-testid="share-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.logo} src="/images/vynthra_logo.png" width={70} height={70} alt="" />
        <p className={`foil ${styles.title}`}>ไพ่ 12 เรือน ของฉัน</p>
        <div className={styles.fan}>
          {left && (
            <div className={`${styles.card} ${styles.left}`}>
              <CardFace card={{ _id: 'l', name: { th: left.name }, imageUrl: left.imageUrl }} radius={6} starSize={14} />
            </div>
          )}
          {right && (
            <div className={`${styles.card} ${styles.right}`}>
              <CardFace card={{ _id: 'r', name: { th: right.name }, imageUrl: right.imageUrl }} radius={6} starSize={14} />
            </div>
          )}
          <div className={`${styles.card} ${styles.centre}`}>
            <CardFace card={{ _id: 'c', name: { th: centre.name }, imageUrl: centre.imageUrl }} radius={6} starSize={18} />
          </div>
        </div>
        {spec.kind === 'single' && centre.name && <p className={styles.cardName}>ไพ่{centre.name}</p>}
        {spec.houseLabel && <p className={styles.house}>{spec.houseLabel}</p>}
        {hasLead(spec) && <p className={styles.says}>ไพ่บอกว่า</p>}
        <p className={styles.quote}>{spec.quote}</p>
        <p className={styles.host}>{spec.host}</p>
      </div>

      <div className={styles.choice} role="group" aria-label="ชื่อเรือนบนภาพ">
        <button type="button" className={styles.option} aria-pressed={!showHouse} onClick={() => onShowHouse(false)}>
          ไม่บอกเรื่องที่ดู
        </button>
        <button type="button" className={styles.option} aria-pressed={showHouse} onClick={() => onShowHouse(true)}>
          บอกชื่อเรือน
        </button>
      </div>

      <button type="button" className={styles.save} disabled={busy} onClick={onSave}>
        {icon('M12 4v11m0 0l-4-4m4 4l4-4M5 20h14')}
        บันทึกภาพ
      </button>
      <button type="button" className={styles.share} disabled={busy} onClick={onShare}>
        {icon('M12 16V4m0 0L8 8m4-4l4 4M5 13v7h14v-7')}
        แชร์ให้เพื่อน
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
