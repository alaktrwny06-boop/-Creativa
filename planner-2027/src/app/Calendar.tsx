import { AnimatePresence, motion } from 'framer-motion';
import { BookHeart, ChevronLeft, ChevronRight, HandHeart, ListChecks, Plus } from 'lucide-react';
import { useState } from 'react';
import type { Todo } from '../lib/types';
import { WEEKDAYS_SHORT } from '../lib/content';
import { addDays, dayLabel, endOfMonth, hijriDay, hijriLabel, inPeriod, monthLabel, relativeDay, sameDay, startOfMonth, startOfWeek, today, toKey } from '../lib/dates';
import { mood as moodOf } from '../lib/moods';
import { PRAYERS } from '../lib/prayer';
import { usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { MoodFace, PrayerGlyph } from '../components/Art';
import { TodoItem, TodoSheet } from '../components/Todos';
import { MonthTracker } from '../components/MonthTracker';
import { AppHeader } from './AppHeader';

const hijriMonthFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { month: 'long', year: 'numeric' });

export function Calendar() {
  const d = usePlanner();
  const now = today();
  const [month, setMonth] = useState(() => startOfMonth(now));
  const [selected, setSelected] = useState(now);
  const [sheet, setSheet] = useState<{ todo?: Todo } | null>(null);

  const first = startOfWeek(startOfMonth(month));
  const last = endOfMonth(month);
  const weeks = Math.ceil((last.getTime() - first.getTime()) / 86400000 / 7 + 0.01);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i));
  const h1 = hijriMonthFmt.format(startOfMonth(month));
  const h2 = hijriMonthFmt.format(last);

  const key = toKey(selected);
  const log = d.days[key];
  const m = moodOf(log?.mood);
  const tasks = d.todos.filter((t) => inPeriod(t, 'daily', selected));
  const prayed = PRAYERS.filter((p) => log?.prayers?.[p.id]).length;
  const habitsDone = d.habits.filter((h) => h.log[key] === true);

  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <div className="app-page">
      <AppHeader title="التقويم" subtitle="أيامك في لمحة: مشاعرك وصلواتك ومهامك." />

      <div className="lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-8">
      <div>
      <section className="rounded-[32px] bg-white p-4 shadow-[0_18px_40px_-30px_rgba(137,66,254,0.6)]">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" aria-label="الشهر السابق" onClick={() => shift(-1)} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-brand-tint hover:text-brand">
            <ChevronRight size={20} />
          </button>
          <div className="text-center" aria-live="polite">
            <p className="text-[18px] font-semibold text-cocoa">{monthLabel(month)}</p>
            <p className="text-[12px] text-ink-faint">{h1 === h2 ? h1 : `${h1.replace(/\s*\d+\s*هـ$/, '')} – ${h2}`}</p>
          </div>
          <button type="button" aria-label="الشهر التالي" onClick={() => shift(1)} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-brand-tint hover:text-brand">
            <ChevronLeft size={20} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[12px] text-ink-faint">
          {WEEKDAYS_SHORT.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={toKey(month)} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.18 }} className="grid grid-cols-7 gap-1">
            {cells.map((c) => {
              const k = toKey(c);
              const inMonth = c.getMonth() === month.getMonth();
              const day = d.days[k];
              const md = moodOf(day?.mood);
              const items = d.todos.filter((t) => inPeriod(t, 'daily', c));
              const allDone = items.length > 0 && items.every((t) => t.done);
              const anyMissed = items.some((t) => t.missed);
              const pr = PRAYERS.filter((p) => day?.prayers?.[p.id]).length;
              const isSel = sameDay(c, selected);
              const isToday = sameDay(c, now);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setSelected(c);
                    if (!inMonth) setMonth(startOfMonth(c));
                  }}
                  aria-pressed={isSel}
                  aria-label={`${dayLabel(c)}${items.length ? `، ${fmt(items.length)} مهام` : ''}${md ? `، ${md.label}` : ''}`}
                  className={cx(
                    'relative flex aspect-[4/5] flex-col items-center justify-center rounded-2xl transition-colors md:aspect-auto md:h-[4.5rem]',
                    isSel ? 'bg-brand text-white' : isToday ? 'bg-brand-tint' : 'hover:bg-sand-soft',
                    !inMonth && 'opacity-35',
                  )}
                >
                  {md && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: md.color }} />}
                  <span className={cx('text-[15px] font-semibold tabular-nums', !isSel && (isToday ? 'text-brand' : 'text-cocoa'))}>{c.getDate()}</span>
                  <span className={cx('text-[9px] tabular-nums', isSel ? 'text-white/70' : 'text-ink-faint')}>{hijriDay(c)}</span>
                  <span className="mt-0.5 flex h-1.5 items-center gap-0.5">
                    {items.length > 0 && <span className={cx('h-1.5 w-1.5 rounded-full', allDone ? 'bg-sun' : isSel ? 'bg-white' : 'bg-brand')} />}
                    {anyMissed && <span className="h-1.5 w-1.5 rounded-full bg-[#E5484D]" />}
                    {pr === 5 && <span className={cx('h-1.5 w-1.5 rounded-full', isSel ? 'bg-sun' : 'bg-[#8ED1B5]')} />}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-ink-faint">
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-brand" />مهام</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sun" />أنجزت كل المهام</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#E5484D]" />مهمة لم تُنجز</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#8ED1B5]" />الصلوات الخمس</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#A57CFF]" />الشعور</span>
        </div>
        {!sameDay(startOfMonth(now), month) && (
          <div className="mt-2 text-center">
            <button type="button" onClick={() => { setMonth(startOfMonth(now)); setSelected(now); }} className="rounded-full bg-brand-tint px-3 py-1 text-[12px] font-medium text-brand">
              العودة إلى اليوم
            </button>
          </div>
        )}
      </section>

      <div className="mt-4">
        <MonthTracker month={month} />
      </div>
      </div>

      {/* selected day */}
      <section className="mt-6 lg:mt-0">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold text-cocoa">{relativeDay(selected)}</h2>
            <p className="text-[12px] text-ink-faint">
              {dayLabel(selected)} {selected.getFullYear()} · {hijriLabel(selected)}
            </p>
          </div>
          {m && (
            <span className="flex items-center gap-1.5 rounded-full py-1 pe-3 ps-1 text-[13px] font-medium text-cocoa" style={{ background: m.soft }}>
              <MoodFace id={m.id} color={m.color} size={26} />
              {m.label}
            </span>
          )}
        </div>

        <div className="space-y-3">
          <Row icon={<HandHeart size={17} />} title="الصلوات" meta={`${fmt(prayed)} من 5`}>
            <div className="flex gap-2">
              {PRAYERS.map((p) => (
                <span key={p.id} className="flex flex-col items-center gap-1">
                  <PrayerGlyph id={p.id} done={!!log?.prayers?.[p.id]} size={30} />
                  <span className="text-[10px] text-ink-faint">{p.name}</span>
                </span>
              ))}
            </div>
          </Row>

          <Row
            icon={<ListChecks size={17} />}
            title="المهام"
            meta={tasks.length ? `${fmt(tasks.filter((t) => t.done).length)} من ${fmt(tasks.length)}` : undefined}
            action={
              <button type="button" onClick={() => setSheet({})} className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-[12px] font-medium text-brand">
                <Plus size={13} />
                مهمة
              </button>
            }
          >
            {tasks.length === 0 ? (
              <p className="text-[13px] text-ink-faint">لا مهام في هذا اليوم.</p>
            ) : (
              <ul className="-mx-1 space-y-2">
                <AnimatePresence initial={false}>
                  {tasks.map((t) => (
                    <TodoItem key={t.id} todo={t} onEdit={() => setSheet({ todo: t })} showDate={false} />
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </Row>

          {(log?.vent || log?.moodNote) && (
            <Row icon={<BookHeart size={17} />} title="فضفضتي">
              {log?.moodNote && <p className="mb-1 text-[13px] text-ink-muted">«{log.moodNote}»</p>}
              {log?.vent && <p className="whitespace-pre-line text-[14px] leading-7 text-ink">{log.vent}</p>}
            </Row>
          )}

          {habitsDone.length > 0 && (
            <p className="rounded-[22px] bg-brand-tint px-4 py-3 text-[13px] text-brand-deep">
              العادات المنجزة: {habitsDone.map((h) => h.name).join('، ')}
            </p>
          )}
        </div>
      </section>
      </div>

      <TodoSheet open={!!sheet} onClose={() => setSheet(null)} todo={sheet?.todo} period="daily" anchor={selected} />
    </div>
  );
}

function Row({ icon, title, meta, action, children }: { icon: React.ReactNode; title: string; meta?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-[26px] bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold text-cocoa">
          <span className="text-brand">{icon}</span>
          {title}
          {meta && <span className="text-[12px] font-normal text-ink-faint">· {meta}</span>}
        </h3>
        {action}
      </div>
      {children}
    </div>
  );
}
