import type { ReactNode } from 'react';
import type { StepId } from '../lib/types';

/*
 * Brand illustrations, drawn in the BAD' | بدء style: solid rounded shapes,
 * purple / lavender / yellow, charcoal only for small details, and the logo's checkmark as a motif.
 */
const P = '#8942FE';
const PD = '#7330E6';
const L = '#D4CDFF';
const LT = '#EEE9FF';
const Y = '#FED728';
const YS = '#FFEBA2';
const C = '#212529';
const W = '#FFFFFF';

const Spark = ({ x, y, s, c }: { x: number; y: number; s: number; c: string }) => (
  <path d={`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`} fill={c} />
);
const Check = ({ d, c = C, w = 4 }: { d: string; c?: string; w?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);
const Bg = () => <circle cx="100" cy="88" r="66" fill={LT} />;
const Band = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <>
    <rect x={x} y={y} width={w} height="24" rx="16" fill={P} />
    <rect x={x} y={y + 12} width={w} height="12" fill={P} />
  </>
);

const ART: Record<string, (bare?: boolean) => ReactNode> = {
  intro: (bare) => (
    <>
      {!bare && <Bg />}
      <rect x="54" y="48" width="108" height="84" rx="16" fill={L} />
      <rect x="46" y="40" width="108" height="84" rx="16" fill={W} />
      <Band x={46} y={40} w={108} />
      <rect x="88" y="46" width="24" height="6" rx="3" fill={W} opacity=".55" />
      <circle cx="76" cy="92" r="17" fill={YS} />
      <circle cx="76" cy="87" r="6.5" fill={P} />
      <path d="M64 105a12 10 0 0 1 24 0z" fill={P} />
      <rect x="100" y="80" width="40" height="7" rx="3.5" fill={C} />
      <rect x="100" y="93" width="30" height="7" rx="3.5" fill={L} />
      <rect x="100" y="106" width="36" height="7" rx="3.5" fill={L} />
      <Spark x={164} y={40} s={9} c={Y} />
      <Spark x={36} y={116} s={6} c={P} />
    </>
  ),
  reflect: (bare) => (
    <>
      {!bare && <Bg />}
      <rect x="58" y="46" width="96" height="88" rx="16" fill={L} transform="rotate(-7 106 90)" />
      <rect x="50" y="42" width="96" height="88" rx="16" fill={W} />
      <Band x={50} y={42} w={96} />
      <rect x="70" y="32" width="8" height="20" rx="4" fill={C} />
      <rect x="118" y="32" width="8" height="20" rx="4" fill={C} />
      <text x="98" y="110" textAnchor="middle" fontFamily="IBM Plex Sans Arabic, sans-serif" fontSize="28" fontWeight="700" fill={C}>
        2026
      </text>
      <circle cx="156" cy="52" r="13" fill={Y} />
      <Spark x={40} y={62} s={7} c={Y} />
      <Spark x={162} y={120} s={6} c={P} />
    </>
  ),
  vision: (bare) => (
    <>
      {!bare && <Bg />}
      <circle cx="62" cy="54" r="13" fill={Y} />
      <path d="M42 126L84 72L126 126Z" fill={L} stroke={L} strokeWidth="10" strokeLinejoin="round" />
      <path d="M78 126L120 58L162 126Z" fill={P} stroke={P} strokeWidth="10" strokeLinejoin="round" />
      <path d="M109 74L120 58L131 74L125 70L120 76L115 70Z" fill={W} stroke={W} strokeWidth="3" strokeLinejoin="round" />
      <path d="M120 56V28" stroke={C} strokeWidth="4" strokeLinecap="round" />
      <path d="M120 28L146 35L120 43Z" fill={Y} stroke={Y} strokeWidth="3" strokeLinejoin="round" />
      <rect x="32" y="128" width="140" height="6" rx="3" fill={C} />
      <Spark x={164} y={80} s={7} c={Y} />
    </>
  ),
  goals: (bare) => (
    <>
      {!bare && <Bg />}
      <circle cx="96" cy="92" r="46" fill={P} />
      <circle cx="96" cy="92" r="33" fill={W} />
      <circle cx="96" cy="92" r="20" fill={L} />
      <circle cx="96" cy="92" r="9" fill={Y} />
      <path d="M98 90L148 40" stroke={C} strokeWidth="6" strokeLinecap="round" />
      <path d="M143 43L160 34L153 51Z" fill={Y} stroke={Y} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="126" r="13" fill={Y} />
      <Check d="M44 126l4.5 4.5l8-9" w={3.5} />
      <Spark x={46} y={48} s={7} c={Y} />
      <Spark x={160} y={112} s={6} c={P} />
    </>
  ),
  board: (bare) => (
    <>
      {!bare && <Bg />}
      <g transform="rotate(-10 70 92)">
        <rect x="40" y="56" width="62" height="72" rx="12" fill={W} />
        <rect x="47" y="63" width="48" height="42" rx="7" fill={L} />
        <path d="M49 103L65 82L77 94L85 86L93 103Z" fill={P} />
        <circle cx="84" cy="73" r="5" fill={Y} />
        <rect x="52" y="113" width="30" height="5" rx="2.5" fill={L} />
      </g>
      <g transform="rotate(8 130 86)">
        <rect x="100" y="48" width="62" height="72" rx="12" fill={Y} />
        <path d="M131 94C113 82 117 66 125 66C129 66 131 70 131 70C131 70 133 66 137 66C145 66 149 82 131 94Z" fill={P} />
        <rect x="112" y="102" width="38" height="5" rx="2.5" fill={C} opacity=".75" />
      </g>
      <circle cx="73" cy="52" r="5.5" fill={P} />
      <circle cx="131" cy="44" r="5.5" fill={C} />
      <Spark x={164} y={130} s={7} c={P} />
      <Spark x={34} y={44} s={6} c={Y} />
    </>
  ),
  plan: (bare) => (
    <>
      {!bare && <Bg />}
      <rect x="46" y="40" width="108" height="92" rx="16" fill={W} />
      <Band x={46} y={40} w={108} />
      <rect x="58" y="74" width="40" height="22" rx="7" fill={L} />
      <rect x="102" y="74" width="40" height="22" rx="7" fill={Y} />
      <rect x="58" y="100" width="40" height="22" rx="7" fill={YS} />
      <rect x="102" y="100" width="40" height="22" rx="7" fill={L} />
      <Check d="M70 85l5 5l10-10" c={P} />
      <g transform="rotate(35 152 104)">
        <rect x="146" y="78" width="12" height="44" rx="3" fill={Y} />
        <path d="M146 122L152 134L158 122Z" fill={C} />
        <rect x="146" y="72" width="12" height="9" rx="3" fill={P} />
      </g>
      <Spark x={38} y={54} s={7} c={Y} />
    </>
  ),
  habits: (bare) => (
    <>
      {!bare && <Bg />}
      <path d="M100 100V58" stroke={P} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 80C84 80 72 68 72 54C88 54 100 63 100 80Z" fill={P} />
      <path d="M100 68C116 68 128 57 128 42C112 42 100 51 100 68Z" fill={L} />
      <circle cx="100" cy="54" r="6" fill={Y} />
      <path d="M76 106H124L118 134Q117 138 113 138H87Q83 138 82 134Z" fill={Y} />
      <rect x="70" y="98" width="60" height="13" rx="6.5" fill={P} />
      <path d="M148 58C148 58 139 69 139 75A9 9 0 0 0 157 75C157 69 148 58 148 58Z" fill={L} />
      <circle cx="52" cy="70" r="16" fill={W} />
      <path d="M52 58C57 65 61 68 61 74A9 9 0 0 1 43 74C43 69 47 67 48 62C50 66 51 66 52 58Z" fill={Y} />
      <Spark x={152} y={120} s={6} c={P} />
    </>
  ),
  letter: (bare) => (
    <>
      {!bare && <Bg />}
      <rect x="62" y="38" width="76" height="70" rx="9" fill={W} />
      <rect x="74" y="52" width="52" height="5" rx="2.5" fill={L} />
      <rect x="74" y="64" width="40" height="5" rx="2.5" fill={L} />
      <rect x="74" y="76" width="46" height="5" rx="2.5" fill={L} />
      <path d="M46 82L100 112L154 82V128Q154 136 146 136H54Q46 136 46 128Z" fill={P} />
      <path d="M48 132L88 106M152 132L112 106" stroke={PD} strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="112" r="13" fill={Y} />
      <path d="M100 119C92 113 94 105 98 105C99.5 105 100 107 100 107C100 107 100.5 105 102 105C106 105 108 113 100 119Z" fill={P} />
      <Spark x={158} y={50} s={9} c={Y} />
      <Spark x={40} y={62} s={6} c={P} />
    </>
  ),
  summary: (bare) => (
    <>
      {!bare && <Bg />}
      <path d="M72 54Q52 52 54 69Q56 84 76 86M128 54Q148 52 146 69Q144 84 124 86" fill="none" stroke={Y} strokeWidth="8" strokeLinecap="round" />
      <path d="M70 42H130V70A30 30 0 0 1 70 70Z" fill={Y} />
      <Check d="M86 64l9 9l18-18" c={bare ? P : W} w={7} />
      <rect x="93" y="98" width="14" height="16" rx="3" fill={bare ? W : P} />
      <rect x="74" y="112" width="52" height="18" rx="7" fill={bare ? W : P} />
      <rect x="40" y="40" width="10" height="5" rx="2.5" fill={bare ? W : P} transform="rotate(-25 45 42)" />
      <circle cx="160" cy="44" r="4.5" fill={L} />
      <circle cx="48" cy="96" r="3.5" fill={Y} />
      <Spark x={158} y={102} s={8} c={bare ? W : P} />
      <Spark x={36} y={70} s={6} c={Y} />
    </>
  ),
};

export function Illustration({ name, className, bare }: { name: StepId | string; className?: string; bare?: boolean }) {
  const art = ART[name];
  if (!art) return null;
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden fill="none">
      {art(bare)}
    </svg>
  );
}

/* ---------- small stickers for the welcome hero ---------- */

export function StickerCheck({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="30" fill={Y} />
      <Check d="M20 32l8 8l16-17" w={6} />
    </svg>
  );
}
export function StickerStar({ className, color = L }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <Spark x={32} y={32} s={30} c={color} />
    </svg>
  );
}
export function StickerPill({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 40" className={className} aria-hidden>
      <rect width="96" height="40" rx="20" fill={P} />
      <circle cx="22" cy="20" r="8" fill={Y} />
      <rect x="38" y="16" width="40" height="8" rx="4" fill={W} opacity=".85" />
    </svg>
  );
}
export function StickerSquiggle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 30" className={className} aria-hidden>
      <path d="M4 18C14 4 22 4 30 15S46 26 54 14S70 4 76 12" fill="none" stroke={P} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
