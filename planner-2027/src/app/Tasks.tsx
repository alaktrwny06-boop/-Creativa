import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, CornerDownLeft, Plus } from 'lucide-react';
import { useState } from 'react';
import type { TaskPeriod, Todo } from '../lib/types';
import { WEEKDAYS_SHORT } from '../lib/content';
import { addDays, defaultDue, inPeriod, isCurrent, isOverdue, periodTitle, sameDay, shiftAnchor, startOfWeek, today, toKey } from '../lib/dates';
import { usePlanner } from '../store/planner';
import { haptic } from '../lib/native';
import { cx, fmt } from '../lib/utils';
import { PERIODS, TodoItem, TodoSheet } from '../components/Todos';
import { Segmented } from '../components/ui';
import { AppHeader } from './AppHeader';
import { DailyHeader, MonthlyHeader, WeeklyHeader } from '../components/PlanHeaders';
import { TasksArt } from '../components/Art';

const PERIOD_KEY = 'planner-2027:tasks-period';
export const openTasks = (p: TaskPeriod) => sessionStorage.setItem(PERIOD_KEY, p);

export function Tasks() {
  const todos = usePlanner((s) => s.todos);
  const updateTodo = usePlanner((s) => s.updateTodo);
  const [period, setPeriodState] = useState<TaskPeriod>(() => (sessionStorage.getItem(PERIOD_KEY) as TaskPeriod) || 'daily');
  const [anchor, setAnchor] = useState(today);
  const [sheet, setSheet] = useState<{ todo?: Todo } | null>(null);

  const setPeriod = (p: TaskPeriod) => {
    setPeriodState(p);
    sessionStorage.setItem(PERIOD_KEY, p);
    setAnchor(today());
  };

  const list = todos.filter((t) => inPeriod(t, period, anchor));
  const open = list.filter((t) => !t.done);
  const done = list.filter((t) => t.done);
  const current = isCurrent(period, anchor);
  const overdue = current ? todos.filter((t) => t.period === period && isOverdue(t) && !inPeriod(t, period, anchor)) : [];
  const { title, sub } = periodTitle(period, anchor);
  const pct = list.length ? Math.round((done.length / list.length) * 100) : 0;
  const noun = PERIODS.find((p) => p.id === period)!.noun;

  return (
    <div className="app-page app-narrow">
      <AppHeader title="التخطيط" subtitle="خطّط ليومك وأسبوعك وشهرك، وكافئ نفسك على الإنجاز." />

      <Segmented name="نوع المهام" value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ id: p.id, label: p.label }))} />

      {/* period navigator */}
      <div className="mt-4 rounded-[28px] bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <NavArrow label="السابق" onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}>
            <ChevronRight size={20} />
          </NavArrow>
          <div className="text-center" aria-live="polite">
            <p className="text-[17px] font-semibold text-cocoa">{title}</p>
            <p className="text-[12px] text-ink-faint">{sub}</p>
          </div>
          <NavArrow label="التالي" onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}>
            <ChevronLeft size={20} />
          </NavArrow>
        </div>
        {period === 'daily' && <WeekStrip anchor={anchor} onPick={setAnchor} todos={todos} />}
        {!current && (
          <div className="mt-2 text-center">
            <button type="button" onClick={() => setAnchor(today())} className="rounded-full bg-brand-tint px-3 py-1 text-[12px] font-medium text-brand">
              العودة إلى {period === 'daily' ? 'اليوم' : period === 'weekly' ? 'هذا الأسبوع' : 'هذا الشهر'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-4">
        {period === 'daily' ? <DailyHeader anchor={anchor} /> : period === 'weekly' ? <WeeklyHeader anchor={anchor} /> : <MonthlyHeader anchor={anchor} />}
      </div>

      <h2 className="mb-1 mt-7 text-[17px] font-semibold text-cocoa">مهام {noun}</h2>

      {/* progress */}
      {list.length > 0 && (
        <div className="mt-5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
            <motion.div className="h-full rounded-full bg-brand" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 160, damping: 24 }} />
          </div>
          <span className="text-[13px] tabular-nums text-ink-muted">
            {fmt(done.length)} من {fmt(list.length)}
          </span>
        </div>
      )}

      {overdue.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-[14px] font-semibold text-[#C2334D]">مهام متأخرة</h2>
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {overdue.map((t) => (
                <TodoItem
                  key={t.id}
                  todo={t}
                  onEdit={() => setSheet({ todo: t })}
                  extra={
                    <button
                      type="button"
                      onClick={() => {
                        updateTodo(t.id, { date: toKey(defaultDue(period, today())) });
                        haptic('light');
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sand-soft px-3 py-1.5 text-[12px] text-ink-muted hover:bg-brand-tint hover:text-brand"
                    >
                      <CornerDownLeft size={13} />
                      إلى {noun}
                    </button>
                  }
                />
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      <section className="mt-3">
        {list.length === 0 ? (
          <div className="flex flex-col items-center rounded-[28px] bg-white/70 px-6 py-8 text-center">
            <TasksArt className="w-32" />
            <h3 className="mt-2 text-[16px] font-semibold text-cocoa">لا توجد مهام {period === 'daily' ? 'في هذا اليوم' : period === 'weekly' ? 'في هذا الأسبوع' : 'في هذا الشهر'}</h3>
            <p className="mt-1 max-w-xs text-[13px] leading-6 text-ink-muted">ابدأ بمهمة واحدة واضحة، فالخطوة الأولى أهم الخطوات.</p>
            <button type="button" onClick={() => setSheet({})} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-[14px] font-medium text-white">
              <Plus size={17} />
              إضافة مهمة
            </button>
          </div>
        ) : (
          <>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {open.map((t) => (
                  <TodoItem key={t.id} todo={t} onEdit={() => setSheet({ todo: t })} showDate={period !== 'daily'} />
                ))}
              </AnimatePresence>
            </ul>
            {open.length === 0 && <p className="rounded-[20px] bg-brand-tint px-4 py-3 text-center text-[14px] font-medium text-brand-deep">أنجزت كل مهام {noun}. أحسنت!</p>}
            {done.length > 0 && (
              <>
                <h2 className="mb-2 mt-6 text-[13px] font-medium text-ink-faint">المُنجزة ({fmt(done.length)})</h2>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {done.map((t) => (
                      <TodoItem key={t.id} todo={t} onEdit={() => setSheet({ todo: t })} showDate={false} />
                    ))}
                  </AnimatePresence>
                </ul>
              </>
            )}
          </>
        )}
      </section>

      <Fab onClick={() => setSheet({})} />
      <TodoSheet open={!!sheet} onClose={() => setSheet(null)} todo={sheet?.todo} period={period} anchor={anchor} />
    </div>
  );
}

function NavArrow({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-sand-soft hover:text-cocoa">
      {children}
    </button>
  );
}

function WeekStrip({ anchor, onPick, todos }: { anchor: Date; onPick: (d: Date) => void; todos: Todo[] }) {
  const start = startOfWeek(anchor);
  const now = today();
  return (
    <div className="mt-3 grid grid-cols-7 gap-1">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(start, i);
        const items = todos.filter((t) => inPeriod(t, 'daily', d));
        const allDone = items.length > 0 && items.every((t) => t.done);
        const selected = sameDay(d, anchor);
        return (
          <button
            key={i}
            type="button"
            onClick={() => onPick(d)}
            aria-pressed={selected}
            aria-label={`${d.getDate()}${items.length ? `، ${items.length} مهام` : ''}`}
            className={cx(
              'flex flex-col items-center gap-1 rounded-2xl py-2 transition-colors',
              selected ? 'bg-brand text-white' : sameDay(d, now) ? 'bg-brand-tint text-brand-deep' : 'text-ink hover:bg-sand-soft',
            )}
          >
            <span className={cx('text-[11px]', selected ? 'text-white/80' : 'text-ink-faint')}>{WEEKDAYS_SHORT[i]}</span>
            <span className="text-[15px] font-semibold tabular-nums">{d.getDate()}</span>
            <span className={cx('h-1.5 w-1.5 rounded-full', !items.length ? 'bg-transparent' : allDone ? (selected ? 'bg-sun' : 'bg-sun') : selected ? 'bg-white' : 'bg-brand')} />
          </button>
        );
      })}
    </div>
  );
}

export function Fab({ onClick, label = 'إضافة مهمة' }: { onClick: () => void; label?: string }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={() => {
        haptic('light');
        onClick();
      }}
      whileTap={{ scale: 0.9 }}
      className="fixed bottom-[calc(6.25rem+max(0.75rem,env(safe-area-inset-bottom)))] left-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_14px_30px_-10px_rgba(137,66,254,0.85)] md:bottom-32 md:left-10 lg:bottom-8"
    >
      <Plus size={26} strokeWidth={2.4} />
    </motion.button>
  );
}
