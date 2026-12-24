import { motion, useReducedMotion } from 'framer-motion';
import type { MoodId, PrayerId } from '../lib/types';

/*
 * Illustrations for the daily app, in the BAD' | بدء palette.
 * Soft rounded shapes, purple / lavender / yellow, a little charcoal for faces.
 */
const P = '#8942FE';
const PD = '#6A2BDB';
const L = '#D4CDFF';
const LT = '#F1EDFF';
const Y = '#FED728';
const YS = '#FFEBA2';
const C = '#212529';
const W = '#FFFFFF';

export type DayPhase = 'dawn' | 'day' | 'sunset' | 'night';

export function dayPhase(now: Date, t: { fajr: Date; sunrise: Date; asr: Date; maghrib: Date; isha: Date }): DayPhase {
  if (now < t.fajr || now >= t.isha) return 'night';
  if (now < t.sunrise) return 'dawn';
  if (now < t.asr) return 'day';
  return 'sunset';
}

const SKY: Record<DayPhase, { top: string; bottom: string; far: string; near: string; ink: 'light' | 'dark' }> = {
  dawn: { top: '#B9A6FF', bottom: '#FFE3C2', far: '#A58BFF', near: '#7B4BF0', ink: 'light' },
  day: { top: '#EDE7FF', bottom: '#FFF6D6', far: '#D4CDFF', near: '#B79BFF', ink: 'dark' },
  sunset: { top: '#9A6BFF', bottom: '#FFC98A', far: '#7E4CF2', near: '#5A23C9', ink: 'light' },
  night: { top: '#1E1446', bottom: '#4A26A8', far: '#3A1F8A', near: '#25145E', ink: 'light' },
};
export const skyInk = (p: DayPhase) => SKY[p].ink;

/** Full-bleed header scene: sky, sun or moon, dunes and a mosque on the horizon. */
export function SkyScene({ phase, className }: { phase: DayPhase; className?: string }) {
  const s = SKY[phase];
  const reduce = useReducedMotion();
  // sun / moon sit on the left: the greeting is right-aligned (RTL)
  const sun = phase === 'day' ? { x: 120, y: 80 } : phase === 'dawn' ? { x: 124, y: 150 } : { x: 120, y: 136 };
  return (
    <svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`sky-${phase}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s.top} />
          <stop offset="1" stopColor={s.bottom} />
        </linearGradient>
        <radialGradient id={`glow-${phase}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={phase === 'night' ? '#FFF6C8' : Y} stopOpacity=".55" />
          <stop offset="1" stopColor={phase === 'night' ? '#FFF6C8' : Y} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="230" fill={`url(#sky-${phase})`} />

      {phase === 'night' ? (
        <>
          {[
            [40, 40, 1.6], [92, 74, 1.1], [150, 30, 1.4], [200, 128, 1], [280, 118, 1.4], [345, 112, 1.2], [70, 22, 1.2], [170, 112, 1], [60, 120, 1.2], [236, 106, 0.9],
          ].map(([x, y, r], i) => (
            <motion.circle
              key={i}
              cx={x}
              cy={y}
              r={r * 1.4}
              fill="#FFF6C8"
              initial={false}
              animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
              transition={{ duration: 2.4 + (i % 4) * 0.6, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
          <circle cx="118" cy="80" r="60" fill={`url(#glow-${phase})`} />
          <mask id="crescent">
            <rect width="400" height="230" fill="#fff" />
            <circle cx="130" cy="72" r="21" fill="#000" />
          </mask>
          <circle cx="118" cy="80" r="24" fill="#FFF3B0" mask="url(#crescent)" />
        </>
      ) : (
        <>
          <circle cx={sun.x} cy={sun.y} r="80" fill={`url(#glow-${phase})`} />
          <motion.g initial={false} animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: `${sun.x}px ${sun.y}px` }}>
            {Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2;
              return <line key={i} x1={sun.x + Math.cos(a) * 38} y1={sun.y + Math.sin(a) * 38} x2={sun.x + Math.cos(a) * 48} y2={sun.y + Math.sin(a) * 48} stroke={Y} strokeWidth="4" strokeLinecap="round" opacity=".7" />;
            })}
          </motion.g>
          <circle cx={sun.x} cy={sun.y} r="28" fill={Y} />
          {/* clouds */}
          <motion.g initial={false} animate={reduce ? undefined : { x: [0, 14, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}>
            <path d="M232 120c0-10 9-17 19-15 3-9 12-14 21-11 6 2 10 7 11 13 8 0 14 6 14 13H232z" fill={W} opacity={phase === 'day' ? 0.95 : 0.55} />
          </motion.g>
          <motion.g initial={false} animate={reduce ? undefined : { x: [0, -10, 0] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}>
            <path d="M168 128c0-7 6-12 13-11 2-6 9-10 15-8 4 1 7 5 8 9 6 0 10 4 10 10h-46z" fill={W} opacity={phase === 'day' ? 0.85 : 0.45} />
          </motion.g>
        </>
      )}

      {/* far dunes */}
      <path d="M0 176C60 150 110 160 160 168s110 4 150-14 70-12 90-4v84H0z" fill={s.far} />
      {/* mosque */}
      <g fill={s.near} transform="translate(64 108)">
        <rect x="0" y="10" width="9" height="76" rx="4" />
        <path d="M4.5 0l5 10h-10z" />
        <circle cx="4.5" cy="-2" r="2.4" />
        <rect x="18" y="52" width="74" height="34" rx="4" />
        <path d="M24 54c0-22 15-36 31-36s31 14 31 36z" />
        <rect x="53.5" y="6" width="3" height="14" rx="1.5" />
        <path d="M55 2a5 5 0 1 0 4 8a4 4 0 1 1-4-8z" />
        <rect x="100" y="24" width="9" height="62" rx="4" />
        <path d="M104.5 14l5 10h-10z" />
      </g>
      {/* near dunes */}
      <path d="M0 196c50-22 120-24 190-10s140 18 210-6v50H0z" fill={s.near} />
      <path d="M0 214c70-14 150-10 220 0s130 6 180-4v20H0z" fill={phase === 'night' ? '#1A0F42' : PD} opacity=".55" />
    </svg>
  );
}

/** Small icon per prayer: the sun's place in the sky. */
export function PrayerGlyph({ id, done, size = 40 }: { id: PrayerId; done?: boolean; size?: number }) {
  const bg = done ? P : LT;
  const hz = done ? '#B79BFF' : L;
  const sunC = done ? Y : '#B79BFF';
  const pos: Record<PrayerId, { x: number; y: number } | null> = {
    fajr: { x: 20, y: 29 },
    dhuhr: { x: 20, y: 12 },
    asr: { x: 28, y: 17 },
    maghrib: { x: 20, y: 27 },
    isha: null,
  };
  const p = pos[id];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <defs>
        <clipPath id={`pc-${id}`}>
          <circle cx="20" cy="20" r="19" />
        </clipPath>
      </defs>
      <circle cx="20" cy="20" r="19" fill={bg} />
      <g clipPath={`url(#pc-${id})`}>
        {p ? (
          <>
            <circle cx={p.x} cy={p.y} r={id === 'dhuhr' ? 6.5 : 6} fill={sunC} />
            {id === 'fajr' && <circle cx="20" cy="29" r="10" fill={sunC} opacity=".25" />}
          </>
        ) : (
          <>
            <circle cx="21" cy="15" r="6.5" fill={done ? '#FFF3B0' : '#B79BFF'} />
            <circle cx="24" cy="13" r="5.6" fill={bg} />
            <circle cx="11" cy="11" r="1.2" fill={done ? '#FFF3B0' : '#B79BFF'} />
            <circle cx="29" cy="23" r="1" fill={done ? '#FFF3B0' : '#B79BFF'} />
          </>
        )}
        <path d="M0 28c8-4 14-4 20-2s13 3 20-1v15H0z" fill={hz} />
      </g>
    </svg>
  );
}

/** Mood faces: soft blobs with simple expressions. */
export function MoodFace({ id, size = 52, color, active = true }: { id: MoodId; size?: number; color: string; active?: boolean }) {
  const eye = (x: number, y: number) => <circle cx={x} cy={y} r="3" fill={C} />;
  const face: Record<MoodId, JSX.Element> = {
    happy: (
      <>
        <path d="M19 25q3-4 6 0M35 25q3-4 6 0" fill="none" stroke={C} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M21 34q9 10 18 0" fill={C} />
        <circle cx="16" cy="33" r="3.4" fill="#FF9DB0" opacity=".55" />
        <circle cx="44" cy="33" r="3.4" fill="#FF9DB0" opacity=".55" />
      </>
    ),
    calm: (
      <>
        <path d="M19 26q3 3 6 0M35 26q3 3 6 0" fill="none" stroke={C} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M24 36q6 4 12 0" fill="none" stroke={C} strokeWidth="2.8" strokeLinecap="round" />
      </>
    ),
    grateful: (
      <>
        <path d="M22 22.5c-1.6-2.6-5.6-1.2-4.6 1.8.6 1.8 4.6 4.2 4.6 4.2s4-2.4 4.6-4.2c1-3-3-4.4-4.6-1.8zM38 22.5c-1.6-2.6-5.6-1.2-4.6 1.8.6 1.8 4.6 4.2 4.6 4.2s4-2.4 4.6-4.2c1-3-3-4.4-4.6-1.8z" fill={C} />
        <path d="M23 35q7 6 14 0" fill="none" stroke={C} strokeWidth="2.8" strokeLinecap="round" />
      </>
    ),
    tired: (
      <>
        <path d="M18 26h7M35 26h7" stroke={C} strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="30" cy="37" rx="3.5" ry="4" fill={C} />
        <path d="M46 14l4 0-4 5 4 0" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity=".5" />
      </>
    ),
    anxious: (
      <>
        {eye(22, 26)}
        {eye(38, 26)}
        <path d="M17 20l6-2M43 20l-6-2" stroke={C} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M22 38q2-3 4 0t4 0 4 0 4 0" fill="none" stroke={C} strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
    sad: (
      <>
        {eye(22, 26)}
        {eye(38, 26)}
        <path d="M23 39q7-6 14 0" fill="none" stroke={C} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M43 30q2 4 0 6q-2-2 0-6z" fill="#7FB3FF" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden style={{ opacity: active ? 1 : 0.55 }}>
      <path d="M30 4c14 0 26 9 26 25s-10 27-26 27S4 46 4 30 16 4 30 4z" fill={color} />
      <path d="M14 14c4-5 10-7 16-7" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" opacity=".5" />
      {face[id]}
    </svg>
  );
}

/** Weekly reward: a gift box that opens when unlocked. */
export function GiftArt({ open = false, className }: { open?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="64" r="50" fill={open ? YS : LT} />
      {open && (
        <g>
          {[
            [26, 34, Y], [94, 30, P], [100, 66, Y], [18, 70, P], [60, 14, Y],
          ].map(([x, y, c], i) => (
            <motion.path
              key={i}
              d={`M${x} ${Number(y) - 6}Q${x} ${y} ${Number(x) + 6} ${y}Q${x} ${y} ${x} ${Number(y) + 6}Q${x} ${y} ${Number(x) - 6} ${y}Q${x} ${y} ${x} ${Number(y) - 6}Z`}
              fill={String(c)}
              initial={false}
              animate={reduce ? undefined : { scale: [0.6, 1.15, 0.6], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25 }}
              style={{ transformOrigin: `${x}px ${y}px` }}
            />
          ))}
          <circle cx="60" cy="52" r="14" fill={Y} />
          <path d="M53 52l5 5 9-10" fill="none" stroke={C} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <rect x="28" y="66" width="64" height="38" rx="8" fill={P} />
      <rect x="54" y="66" width="12" height="38" fill={Y} />
      <g transform={open ? 'rotate(-18 28 62)' : undefined}>
        <rect x="22" y={open ? 52 : 54} width="76" height="16" rx="6" fill={PD} />
        <rect x="54" y={open ? 52 : 54} width="12" height="16" fill={YS} />
        {!open && (
          <>
            <path d="M60 54c-6-12-22-14-20-4 1 5 12 6 20 4z" fill={Y} />
            <path d="M60 54c6-12 22-14 20-4-1 5-12 6-20 4z" fill={Y} />
          </>
        )}
      </g>
    </svg>
  );
}

/** Notebook with a pen, for the venting space. */
export function NotebookArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="62" r="48" fill={LT} />
      <rect x="32" y="26" width="58" height="74" rx="10" fill={P} transform="rotate(-6 60 63)" />
      <rect x="36" y="24" width="54" height="72" rx="8" fill={W} />
      {[38, 50, 62, 74].map((y) => (
        <rect key={y} x="46" y={y} width={y === 74 ? 24 : 36} height="4" rx="2" fill={L} />
      ))}
      <path d="M58 86c4-4 8 4 12 0s8 4 12 0" fill="none" stroke={P} strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(38 92 70)">
        <rect x="88" y="40" width="9" height="44" rx="4.5" fill={Y} />
        <path d="M88 84h9l-4.5 9z" fill={YS} />
        <path d="M91 89.5h3l-1.5 3z" fill={C} />
      </g>
      <path d="M100 22c3 0 5 3 5 5" fill="none" stroke={Y} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Prayer beads in a circle, for the adhkar. */
export function BeadsArt({ className, progress = 0 }: { className?: string; progress?: number }) {
  const n = 11;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="60" r="50" fill={LT} />
      {Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
        const lit = i / n < progress;
        return <circle key={i} cx={60 + Math.cos(a) * 32} cy={60 + Math.sin(a) * 32} r="7" fill={lit ? P : L} />;
      })}
      <path d="M60 92v10" stroke={PD} strokeWidth="3" strokeLinecap="round" />
      <path d="M54 104h12l-6 10z" fill={Y} />
      <circle cx="60" cy="60" r="13" fill={Y} />
      <path d="M60 52a8 8 0 1 0 6 13a6.4 6.4 0 1 1-6-13z" fill={W} />
    </svg>
  );
}

/** Small sun/moon used beside the adhkar title. */
export function SunMoon({ evening, size = 22 }: { evening?: boolean; size?: number }) {
  return evening ? (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M14 3a9 9 0 1 0 7 14.5A7.5 7.5 0 1 1 14 3z" fill={P} />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="5.5" fill={Y} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={12 + Math.cos(a) * 8} y1={12 + Math.sin(a) * 8} x2={12 + Math.cos(a) * 10.5} y2={12 + Math.sin(a) * 10.5} stroke={Y} strokeWidth="2" strokeLinecap="round" />;
      })}
    </svg>
  );
}

/** A friendly target + check for empty task lists. */
export function TasksArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 120" className={className} aria-hidden>
      <ellipse cx="70" cy="108" rx="44" ry="6" fill={L} opacity=".6" />
      <rect x="34" y="18" width="72" height="86" rx="14" fill={W} stroke={L} strokeWidth="3" />
      <rect x="54" y="10" width="32" height="16" rx="8" fill={P} />
      {[40, 60, 80].map((y, i) => (
        <g key={y}>
          <circle cx="52" cy={y + 4} r="7" fill={i === 0 ? P : LT} />
          {i === 0 && <path d={`M48.5 ${y + 4}l2.5 2.5 4.5-5`} fill="none" stroke={W} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="64" y={y + 1} width={i === 2 ? 20 : 30} height="6" rx="3" fill={i === 0 ? L : '#E6E8EC'} />
        </g>
      ))}
      <path d="M112 30l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill={Y} />
      <circle cx="24" cy="76" r="5" fill={Y} opacity=".8" />
    </svg>
  );
}

/** Calendar page illustration. */
export function CalendarArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="62" r="50" fill={LT} />
      <rect x="26" y="30" width="68" height="64" rx="12" fill={W} />
      <path d="M26 42a12 12 0 0 1 12-12h44a12 12 0 0 1 12 12v6H26z" fill={P} />
      <rect x="40" y="22" width="6" height="16" rx="3" fill={C} />
      <rect x="74" y="22" width="6" height="16" rx="3" fill={C} />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => <circle key={`${c}${r}`} cx={39 + c * 14} cy={60 + r * 12} r="3.4" fill={c === 2 && r === 1 ? Y : L} />))}
      <circle cx="67" cy="72" r="8" fill="none" stroke={Y} strokeWidth="3" />
    </svg>
  );
}
