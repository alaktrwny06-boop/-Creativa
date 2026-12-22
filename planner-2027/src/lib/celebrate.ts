import confetti from 'canvas-confetti';

const COLORS = ['#8942FE', '#D4CDFF', '#FED728', '#FFEBA2'];
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Short burst in brand colours from an element (or the bottom centre). */
export function burst(from?: HTMLElement | null, big = false) {
  if (reduced()) return;
  let origin = { x: 0.5, y: 0.9 };
  if (from) {
    const r = from.getBoundingClientRect();
    origin = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
  }
  confetti({
    particleCount: big ? 140 : 55,
    spread: big ? 100 : 70,
    startVelocity: big ? 45 : 32,
    origin,
    colors: COLORS,
    scalar: 0.9,
    ticks: 160,
    disableForReducedMotion: true,
  });
}

const KEY = 'planner-2027:celebrated';
/** Returns true the first time a key is seen (persisted), so each milestone celebrates once. */
export function firstTime(key: string) {
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (seen.includes(key)) return false;
    localStorage.setItem(KEY, JSON.stringify([...seen, key]));
    return true;
  } catch {
    return false;
  }
}
