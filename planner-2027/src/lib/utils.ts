export const uid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36));

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const arNum = new Intl.NumberFormat('ar-SA-u-nu-latn');
export const fmt = (n: number) => arNum.format(n);

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

/** Arabic plural-aware counter: 1 هدف، 2 هدفان، 3-10 أهداف، 11+ هدفًا */
export function countLabel(n: number, one: string, two: string, few: string, many: string) {
  if (n === 0) return `لا ${few}`;
  if (n === 1) return one;
  if (n === 2) return two;
  if (n <= 10) return `${fmt(n)} ${few}`;
  return `${fmt(n)} ${many}`;
}
