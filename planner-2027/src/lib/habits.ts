import type { Habit } from './types';
import { startOfDay, toKey } from './utils';

const DAY = 86400000;

export function habitStats(h: Habit, today = new Date()) {
  const t = startOfDay(today);
  const isScheduled = (d: Date) => h.days.includes(d.getDay());

  // streak: consecutive scheduled days done, ending today (today may still be pending)
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date(t.getTime() - i * DAY);
    if (!isScheduled(d)) continue;
    const done = h.log[toKey(d)] === true;
    if (done) streak++;
    else if (i === 0) continue;
    else break;
  }

  // rate: scheduled days since the habit started (or its earliest log), up to today
  const logKeys = Object.keys(h.log).sort();
  let start = startOfDay(new Date(h.createdAt));
  if (logKeys[0]) {
    const [y, m, dd] = logKeys[0].split('-').map(Number);
    const first = new Date(y, m - 1, dd);
    if (first < start) start = first;
  }
  let scheduled = 0;
  let done = 0;
  for (let d = new Date(start); d <= t; d = new Date(d.getTime() + DAY)) {
    if (!isScheduled(d)) continue;
    scheduled++;
    if (h.log[toKey(d)] === true) done++;
  }
  // don't penalise today if it isn't done yet
  if (isScheduled(t) && h.log[toKey(t)] === undefined && scheduled > 0) scheduled--;
  const rate = scheduled ? Math.round((done / scheduled) * 100) : 0;
  const values = Object.values(h.log);
  return {
    streak,
    rate,
    done,
    scheduled,
    total: values.filter((v) => v === true).length,
    missed: values.filter((v) => v === false).length,
    todayScheduled: isScheduled(t),
    today: h.log[toKey(t)] as boolean | undefined,
    todayDone: h.log[toKey(t)] === true,
  };
}
