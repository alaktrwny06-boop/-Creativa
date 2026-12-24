import { MONTHS, WEEKDAYS } from './content';
import type { TaskPeriod, Todo } from './types';
import { startOfDay, toKey } from './utils';

export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Weeks start on Sunday, as in Saudi Arabia. */
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -d.getDay());
export const endOfWeek = (d: Date) => addDays(startOfWeek(d), 6);
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
export const today = () => startOfDay(new Date());
export const sameDay = (a: Date, b: Date) => toKey(a) === toKey(b);

/** "الأحد، 3 يناير" */
export const dayLabel = (d: Date) => `${WEEKDAYS[d.getDay()]}، ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const monthLabel = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export function rangeLabel(a: Date, b: Date) {
  return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()]}` : `${shortDate(a)} – ${shortDate(b)}`;
}

/** Relative label for a due date: اليوم، غدًا، أمس، or the weekday and date. */
export function relativeDay(d: Date, now = today()) {
  const diff = Math.round((startOfDay(d).getTime() - now.getTime()) / 86400000);
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'غدًا';
  if (diff === -1) return 'أمس';
  return dayLabel(d);
}

export function inPeriod(t: Todo, period: TaskPeriod, anchor: Date) {
  if (t.period !== period) return false;
  const d = parseKey(t.date);
  if (period === 'daily') return sameDay(d, anchor);
  if (period === 'weekly') return sameDay(startOfWeek(d), startOfWeek(anchor));
  return d.getFullYear() === anchor.getFullYear() && d.getMonth() === anchor.getMonth();
}

export const isOverdue = (t: Todo, now = today()) => !t.done && !t.missed && parseKey(t.date) < now;

/** Default due date for a new task in a period: the day itself, the week's last day, or the month's last day. */
export function defaultDue(period: TaskPeriod, anchor: Date) {
  if (period === 'daily') return startOfDay(anchor);
  if (period === 'weekly') return endOfWeek(anchor);
  return endOfMonth(anchor);
}

export function shiftAnchor(period: TaskPeriod, anchor: Date, n: number) {
  if (period === 'daily') return addDays(anchor, n);
  if (period === 'weekly') return addDays(anchor, 7 * n);
  return new Date(anchor.getFullYear(), anchor.getMonth() + n, 1);
}

export function isCurrent(period: TaskPeriod, anchor: Date, now = today()) {
  if (period === 'daily') return sameDay(anchor, now);
  if (period === 'weekly') return sameDay(startOfWeek(anchor), startOfWeek(now));
  return anchor.getFullYear() === now.getFullYear() && anchor.getMonth() === now.getMonth();
}

export function periodTitle(period: TaskPeriod, anchor: Date, now = today()) {
  if (period === 'daily') return { title: relativeDay(anchor, now), sub: anchor.getFullYear() === now.getFullYear() ? dayLabel(anchor) : `${dayLabel(anchor)} ${anchor.getFullYear()}` };
  if (period === 'weekly') {
    const diff = Math.round((startOfWeek(anchor).getTime() - startOfWeek(now).getTime()) / (7 * 86400000));
    const title = diff === 0 ? 'هذا الأسبوع' : diff === 1 ? 'الأسبوع القادم' : diff === -1 ? 'الأسبوع الماضي' : 'الأسبوع';
    return { title, sub: rangeLabel(startOfWeek(anchor), endOfWeek(anchor)) };
  }
  const diff = (anchor.getFullYear() - now.getFullYear()) * 12 + anchor.getMonth() - now.getMonth();
  const title = diff === 0 ? 'هذا الشهر' : diff === 1 ? 'الشهر القادم' : diff === -1 ? 'الشهر الماضي' : MONTHS[anchor.getMonth()];
  return { title, sub: monthLabel(anchor) };
}

export { toKey };

const hijriFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const hijriDayFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric' });
/** "15 رجب 1448 هـ" */
export const hijriLabel = (d: Date) => hijriFmt.format(d);
export const hijriDay = (d: Date) => hijriDayFmt.format(d);
export const weekKey = (d: Date) => toKey(startOfWeek(d));
export const monthKey = (d: Date) => toKey(d).slice(0, 7);
