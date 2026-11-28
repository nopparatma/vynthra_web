import type { RitualState } from '@/lib/ritual/engine';
import { spreadStatus } from '@/lib/ritual/view';
import styles from './SpreadStatus.module.css';

/** One box for how far the ritual has got, and (while readings are still coming) a card to get to know. */
export default function SpreadStatus({ state }: { state: RitualState }) {
  const status = spreadStatus(state);
  const story = status.latest === null ? undefined : state.cards[status.latest]?.description?.[0];
  const storyTitle = story?.category?.th;
  const storyBody = story?.content?.th;
  const hasStory = Boolean(storyTitle || storyBody);

  return (
    <section className={styles.box} aria-live="polite">
      <h2 className={styles.title}>{status.title}</h2>
      {status.detail && <p className={styles.detail}>{status.detail}</p>}
      {!status.allFailed && (
        <div
          className={styles.track}
          role="progressbar"
          aria-label="ความคืบหน้า"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(status.progress * 100)}
        >
          <div className={styles.fill} style={{ width: `${status.progress * 100}%` }} />
        </div>
      )}
      <p className={styles.stay}>ปิดหน้านี้แล้วกลับมาได้ ไพ่ของคุณยังอยู่ครบ</p>
      {hasStory && (
        <div className={styles.story}>
          <p className={styles.storyLead}>ระหว่างรอ รู้จักไพ่ที่เพิ่งเปิด</p>
          {storyTitle && <h3 className={styles.storyTitle}>{storyTitle}</h3>}
          {storyBody && <p className={styles.storyBody}>{storyBody}</p>}
        </div>
      )}
    </section>
  );
}
