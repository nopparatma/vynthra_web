import { useId } from 'react';
import { BOX_H, BOX_W, DIAL_CENTER, onEllipse } from './spread-geometry';

const GOLD = '#e9d18b';
const VIOLET = '#8e6be8';
const { x: CX, y: CY } = DIAL_CENTER;

/**
 * An astrologer's chart behind the cards (Flutter _DialPainter): soft light, two fine rings,
 * a mark per house, and one gold beam with a diamond to the house whose turn it is.
 */
export default function Dial({ active }: { active: number | null }) {
  const gid = `vy-dial-${useId().replace(/:/g, '')}`;

  const marks = Array.from({ length: 12 }, (_, j) => {
    const deg = (j + 1) * 30;
    const inner = onEllipse(deg, 112, 182);
    const outer = onEllipse(deg, 162, 236);
    const t1 = onEllipse(deg + 15, 112, 182);
    const t2 = onEllipse(deg + 15, 128, 199);
    const tick = <line x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} stroke={GOLD} strokeOpacity={0.22} strokeWidth={1} />;
    if (j !== active) {
      return (
        <g key={j}>
          {tick}
          <circle cx={inner.x} cy={inner.y} r={1.8} fill={GOLD} fillOpacity={0.7} />
        </g>
      );
    }
    const dx = outer.x - inner.x;
    const dy = outer.y - inner.y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const { x, y } = inner;
    return (
      <g key={j}>
        {tick}
        <line
          x1={x - ux * 26}
          y1={y - uy * 26}
          x2={outer.x - ux * 4}
          y2={outer.y - uy * 4}
          stroke={GOLD}
          strokeOpacity={0.9}
          strokeWidth={1.6}
        />
        <path d={`M${x - 4.5} ${y}L${x} ${y - 4.5}L${x + 4.5} ${y}L${x} ${y + 4.5}Z`} fill={GOLD} />
      </g>
    );
  });

  return (
    <svg
      width={BOX_W}
      height={BOX_H}
      viewBox={`0 0 ${BOX_W} ${BOX_H}`}
      style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <defs>
        {/* Flutter RadialGradient on the 300 x 444 oval: radius is half its shortest side */}
        <radialGradient id={gid} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={150}>
          <stop offset="0" stopColor={GOLD} stopOpacity={0.2} />
          <stop offset="0.55" stopColor={VIOLET} stopOpacity={0.1} />
          <stop offset="1" stopColor={VIOLET} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={CX} cy={CY} rx={150} ry={222} fill={`url(#${gid})`} />
      <g fill="none" strokeWidth={1}>
        <ellipse cx={CX} cy={CY} rx={162} ry={236} stroke={GOLD} strokeOpacity={0.45} />
        <ellipse cx={CX} cy={CY} rx={112} ry={182} stroke={GOLD} strokeOpacity={0.34} />
        <ellipse cx={CX} cy={CY} rx={104} ry={174} stroke="#fff" strokeOpacity={0.1} />
      </g>
      {marks}
    </svg>
  );
}
