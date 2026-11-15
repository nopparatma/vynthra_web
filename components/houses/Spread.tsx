'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import CardBack from '@/components/cards/CardBack';
import CardFace from '@/components/cards/CardFace';
import Halo from '@/components/cards/Halo';
import RaisedCard from '@/components/cards/RaisedCard';
import Background from '@/components/ui/Background';
import FootFade from '@/components/ui/FootFade';
import GoldButton from '@/components/ui/GoldButton';
import Header from '@/components/ui/Header';
import { useFitScale } from '@/components/ui/useFitScale';
import Progress from '@/components/ui/Progress';
import type { Ritual, RitualState } from '@/lib/ritual/engine';
import { markFromSpread, markOnSpread } from '@/lib/ritual/nav';
import { HOUSE_ABOUT, HOUSE_SHORT } from '@/lib/ritual/houses';
import Dial from './Dial';
import { useRequireRitual, useRitual } from './RitualProvider';
import { BOX_H, BOX_W, cardRect, DIAL_CENTER, type Rect } from './spread-geometry';
import styles from './Spread.module.css';

const COUNT = 12;
/** Halo ring discs behind the raised card: (centre, radius) from houses_spread_page.dart. */
const HALO_REVEAL = { x: 220, y: 308, r: 107 };
const HALO_SELECT = { x: 220, y: 278, r: 96 };
/** The raised card: where it sits while being turned, and while chosen. */
const RAISED_REVEAL: Rect = { x: 164, y: 206, w: 112, h: 204 };
const RAISED_SELECT: Rect = { x: 168, y: 184, w: 104, h: 188 };
const HALO_GLOW = 43; // Halo draws its glow this far outside the ring

const MOON =
  'M12.01 12c0-3.57 2.2-6.62 5.31-7.87.89-.36.75-1.69-.19-1.9-1.1-.24-2.27-.3-3.48-.14-4.51.6-8.12 4.31-8.59 8.83C4.44 16.93 9.13 22 15.01 22c.73 0 1.43-.08 2.12-.23.95-.21 1.1-1.53.2-1.9-3.22-1.29-5.33-4.41-5.32-7.87z';
const CHECK =
  'M9 16.17L5.53 12.7a.996.996 0 00-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71c.39-.39.39-1.02 0-1.41a.996.996 0 00-1.41 0L9 16.17z';

const px = (r: Rect): React.CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });

/** CSS variables for a card flying from `from` into `to` (both in box units). */
function flight(from: Rect, to: Rect): React.CSSProperties {
  return {
    '--fx': `${from.x + from.w / 2 - (to.x + to.w / 2)}px`,
    '--fy': `${from.y + from.h / 2 - (to.y + to.h / 2)}px`,
    '--fs': `${from.w / to.w}`,
  } as React.CSSProperties;
}

/** The deck in the middle of the dial, where each card is dealt from. */
const DECK: Rect = { x: DIAL_CENTER.x - 29, y: DIAL_CENTER.y - 45, w: 58, h: 90 };

/** An empty place on the dial: a dashed outline (Flutter _DashedRect, 3.5 on, 3.5 off). */
function Dashed({ gold, w, h }: { gold: boolean; w: number; h: number }) {
  return (
    <div className={gold ? `${styles.dashed} ${styles.dashedGold}` : styles.dashed}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <rect
          x="0.6"
          y="0.6"
          width={w - 1.2}
          height={h - 1.2}
          rx="6"
          fill="none"
          stroke={gold ? 'rgba(233, 209, 139, 0.6)' : 'rgba(255, 255, 255, 0.3)'}
          strokeWidth="1.2"
          strokeDasharray="3.5 3.5"
        />
      </svg>
    </div>
  );
}

function HaloAt({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <div className={styles.halo} style={{ left: x - r - HALO_GLOW, top: y - r - HALO_GLOW }}>
      <Halo size={r * 2} />
    </div>
  );
}

interface BoardProps {
  ritual: Ritual;
  state: RitualState;
}

/** The wheel of twelve houses, from the laying of the cards to choosing one to read. */
function Board({ ritual, state }: BoardProps) {
  const { cards, positions, phase, placed, revealed, selected: sel } = state;
  const read = new Set(state.readSet);
  // Cards already down when the page opened (a reload) appear in place; only new ones are dealt or turned.
  const [first] = useState(() => ({ placed, revealed }));
  // Entrance animations that have finished ('deal-3', 'turn-3'). A card's class is dropped once its
  // animation ends, so neither a remount (face -> chosen slot -> face) nor the spread being shown
  // again by Activity (display: none -> block restarts CSS animations) plays it a second time.
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const settle = (key: string) => setSettled((s) => (s.has(key) ? s : new Set(s).add(key)));
  // The chosen card rises into the middle once per choice, not again when the page is shown again.
  const [risen, setRisen] = useState<number | null>(null);
  const [lastSel, setLastSel] = useState(sel);
  if (lastSel !== sel) {
    setLastSel(sel);
    setRisen(null);
  }

  const active =
    sel ?? (phase === 'dealing' ? placed - 1 : phase === 'open' ? null : revealed - (phase === 'paused' ? 0 : 1));

  const houseName = (i: number) => positions[i]?.name?.th ?? '';
  const cardName = (i: number) => cards[i]?.name?.th ?? '';

  const slots = Array.from({ length: COUNT }, (_, i) => {
    const r = cardRect(i);
    const key = i === 0 || i === 11;
    const faceUp = i < revealed;
    const stalled = phase === 'paused' && i === revealed;
    const dim = sel !== null && i !== sel;
    const empty = phase === 'dealing' && i >= placed;
    const hot = (phase === 'dealing' && i === placed - 1) || (phase === 'revealing' && i === revealed - 1) || stalled;

    let kind: 'slot' | 'back' | 'face';
    let body: React.ReactNode;
    if (sel === i) {
      kind = 'slot';
      body = <Dashed gold w={r.w} h={r.h} />;
    } else if (empty) {
      kind = 'slot';
      body = <Dashed gold={key} w={r.w} h={r.h} />;
    } else if (faceUp) {
      kind = 'face';
      body = <CardFace card={cards[i]} />;
    } else {
      kind = 'back';
      body = (
        <>
          <CardBack />
          {phase === 'paused' && !stalled && <span className={styles.shade} />}
        </>
      );
    }

    const cardClass = [
      styles.card,
      sel === i ? '' : hot ? (stalled ? styles.stalled : styles.hot) : styles.resting,
      key && !hot && sel !== i && !empty ? styles.keyBorder : '',
      kind === 'back' && i >= first.placed && !settled.has(`deal-${i}`) ? styles.dealt : '',
      kind === 'face' && i >= first.revealed && !settled.has(`turn-${i}`) ? styles.turned : '',
    ]
      .filter(Boolean)
      .join(' ');
    const label = `เรือน${houseName(i)} ${faceUp ? `ไพ่${cardName(i)}` : ''}${read.has(i) ? ' อ่านแล้ว' : ''}`;
    const onAnimationEnd = (e: React.AnimationEvent) => {
      if (e.target === e.currentTarget) settle(`${kind === 'face' ? 'turn' : 'deal'}-${i}`);
    };
    const dimClass = dim ? `${styles.fade} ${styles.dim}` : styles.fade;

    const labelClass = key || hot ? `${styles.label} ${styles.labelGold}` : styles.label;
    const labelBox = { left: r.x - 14, width: r.w + 28 };

    return (
      <div key={i}>
        <div className={`${styles.slot} ${dimClass}`} style={px(r)}>
          {kind === 'face' ? (
            <button
              type="button"
              key={kind}
              className={cardClass}
              aria-label={label}
              aria-pressed={sel === i}
              onClick={() => ritual.tapCard(i)}
              onAnimationEnd={onAnimationEnd}
            >
              {body}
            </button>
          ) : (
            <div
              key={kind}
              className={cardClass}
              style={kind === 'back' ? flight(DECK, r) : undefined}
              role="img"
              aria-label={label}
              onAnimationEnd={onAnimationEnd}
            >
              {body}
            </div>
          )}
        </div>
        {read.has(i) && sel !== i && (
          <span className={`${styles.tick} ${dimClass}`} style={{ left: r.x + r.w - 15, top: r.y - 7 }} aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
              <path d={CHECK} />
            </svg>
          </span>
        )}
        {/* the base of the chart and the summary card keep a gold name above them; the others are named once turned */}
        {key ? (
          <div className={`${labelClass} ${dimClass}`} style={{ ...labelBox, top: r.y - 23 }} aria-hidden="true">
            {HOUSE_SHORT[i]}
          </div>
        ) : (
          (faceUp || stalled) && (
            <div className={`${labelClass} ${dimClass}`} style={{ ...labelBox, top: r.y + r.h + 4 }} aria-hidden="true">
              {HOUSE_SHORT[i]}
            </div>
          )
        )}
      </div>
    );
  });

  let centre: React.ReactNode = null;
  if (phase === 'dealing') {
    const n = Math.min(12, Math.max(1, placed));
    centre = (
      <div className={styles.centre} aria-live="polite">
        <div className={styles.dealCaption}>วางไพ่ลงเรือน</div>
        <div className={styles.dealHouse}>{houseName(n - 1)}</div>
        <div className={styles.dealCount}>ใบที่ {n} จาก 12</div>
      </div>
    );
  } else if (phase === 'revealing' && revealed === 0) {
    centre = (
      <div className={styles.centre}>
        <div className={styles.firstCard}>กำลังเปิดไพ่ใบแรก</div>
      </div>
    );
  } else if (phase === 'revealing') {
    const i = revealed - 1;
    centre = (
      <>
        <div key={i} className={`${styles.raised} ${styles.rise}`} style={{ ...px(RAISED_REVEAL), ...flight(cardRect(i), RAISED_REVEAL) }}>
          <RaisedCard card={cards[i]} width={RAISED_REVEAL.w} height={RAISED_REVEAL.h} />
        </div>
        <div className={styles.revealText} aria-live="polite">
          <div className={styles.revealHouse}>เรือน{houseName(i)}</div>
          <div className={styles.revealCard}>{cardName(i)}</div>
        </div>
      </>
    );
  } else if (phase === 'paused') {
    centre = (
      <>
        <div className={styles.pauseShade} />
        <div className={`${styles.centre} ${styles.pauseBox}`} role="status">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="#e9d18b" aria-hidden="true">
            <path d={MOON} />
          </svg>
          <div className={styles.pauseTitle}>{'ไพ่ใบนี้\nยังเปิดไม่ได้'}</div>
          <div className={styles.pauseBody}>{'การเชื่อมต่อขาดหายไป\nไพ่ทั้ง 12 ใบของคุณยังอยู่ครบ'}</div>
        </div>
      </>
    );
  } else if (sel === null) {
    centre = (
      <div className={styles.centre}>
        <div className={styles.openTitle}>{'ไพ่ 12 เรือน\nของคุณ'}</div>
        <div className={styles.openBody}>{'แต่ละเรือน\nเล่าชีวิตหนึ่งด้าน'}</div>
      </div>
    );
  } else {
    centre = (
      <>
        <button
          type="button"
          key={sel}
          className={`${styles.raised} ${risen === sel ? '' : styles.rise} ${styles.raisedButton}`}
          style={{ ...px(RAISED_SELECT), ...flight(cardRect(sel), RAISED_SELECT) }}
          aria-label={`ไพ่${cardName(sel)}`}
          onClick={() => ritual.tapCard(sel)}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setRisen(sel);
          }}
        >
          <RaisedCard card={cards[sel]} width={RAISED_SELECT.w} height={RAISED_SELECT.h} />
        </button>
        <div className={styles.selectText} aria-live="polite">
          <div className={styles.selectHouse}>เรือน{houseName(sel)}</div>
          <div className={styles.selectAbout}>{HOUSE_ABOUT[sel]}</div>
          <div className={styles.selectCard}>{cardName(sel)}</div>
          <div className={styles.selectHint}>แตะไพ่ใบอื่นเพื่อเปลี่ยนเรื่อง</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Dial active={active !== null && active >= 0 ? active : null} />
      {phase === 'revealing' && revealed > 0 && <HaloAt {...HALO_REVEAL} />}
      {sel !== null && <HaloAt {...HALO_SELECT} />}
      {slots}
      {centre}
    </>
  );
}

function Foot({ ritual, state, onRead }: BoardProps & { onRead(i: number): void }) {
  const { phase, placed, revealed, selected: sel } = state;

  if (phase === 'dealing' || phase === 'revealing') {
    return (
      <div className={styles.footProgress}>
        <Progress label="กำลังอ่านไพ่ของคุณ" value={(placed + revealed) / 24} />
      </div>
    );
  }

  let info: React.ReactNode = null;
  let action: React.ReactNode;
  if (phase === 'paused') {
    info = <Progress label={`หยุดไว้ที่ไพ่ใบที่ ${revealed + 1} จาก 12`} value={(12 + revealed) / 24} live={false} />;
    action = <GoldButton label="เปิดไพ่ต่อ" onPressed={() => ritual.resume()} />;
  } else if (sel === null) {
    info = <div className={styles.footHint}>หรือแตะไพ่เรื่องที่อยากรู้ก่อนก็ได้</div>;
    action = <GoldButton label="เริ่มอ่านจากเรือนวาสนา" onPressed={() => onRead(0)} />;
  } else {
    action = <GoldButton label="อ่านคำทำนายเรื่องนี้" onPressed={() => onRead(sel)} />;
  }
  return (
    <div className={styles.footSlot}>
      <div className={styles.footInfo}>{info}</div>
      <div className={styles.footAction}>{action}</div>
    </div>
  );
}

/** One key per ritual object, so a new draw (or a ritual restored afresh) never inherits a board's state. */
const boardKeys = new WeakMap<Ritual, number>();
let nextBoardKey = 0;
function boardKey(r: Ritual): number {
  let k = boardKeys.get(r);
  if (k === undefined) {
    k = ++nextBoardKey;
    boardKeys.set(r, k);
  }
  return k;
}

/** The spread screen: header, the dial scaled to fit, and the controls fixed at the foot. */
export default function Spread() {
  const router = useRouter();
  const held = useRequireRitual();
  const { clear } = useRitual();
  const { ref: fitRef, scale } = useFitScale(BOX_W, BOX_H);

  const leave = () => {
    clear();
    router.replace('/');
  };
  // shown (mounted, or shown again by Activity): no reading sits above the spread any more
  useEffect(() => {
    markOnSpread();
  }, []);

  const openReading = (i: number) => {
    markFromSpread();
    router.push(`/houses/reading/${i + 1}`);
  };

  return (
    <Background scrim={0.5}>
      <div className={styles.page}>
        <Header title="ไพ่ 12 เรือน" onBack={leave} />
        <div ref={fitRef} className={styles.fit}>
          {held && (
            <div
              className={styles.box}
              style={{ transform: `scale(${scale ?? 1})`, visibility: scale === null ? 'hidden' : undefined }}
            >
              <Board key={boardKey(held.ritual)} ritual={held.ritual} state={held.state} />
            </div>
          )}
        </div>
        <div className={styles.footSpace} aria-hidden="true" />
      </div>
      <div className={styles.foot}>
        <div className={styles.footFade}>
          <FootFade />
        </div>
        {held && (
          <div className={styles.footBody}>
            <Foot ritual={held.ritual} state={held.state} onRead={openReading} />
          </div>
        )}
      </div>
    </Background>
  );
}
