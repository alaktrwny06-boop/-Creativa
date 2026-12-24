import { AnimatePresence } from 'framer-motion';
import { Check, ChevronLeft, Clock, X } from 'lucide-react';
import { useState } from 'react';
import type { Todo } from '../lib/types';
import { endOfMonth, isOverdue, monthLabel, parseKey, startOfMonth } from '../lib/dates';
import { PRAYERS } from '../lib/prayer';
import { usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { Sheet } from './Overlay';
import { TodoItem, TodoSheet } from './Todos';
import { ProgressRing } from './ui';

type Filter = 'all' | 'done' | 'missed' | 'open';

export function monthTodos(todos: Todo[], month: Date) {
  const a = startOfMonth(month).getTime();
  const b = endOfMonth(month).getTime();
  return todos
    .filter((t) => {
      const d = parseKey(t.date).getTime();
      return d >= a && d <= b;
    })
    .sort((x, y) => x.date.localeCompare(y.date));
}

/** «متتبع الشهر»: a summary card that opens every task of the month, split into done / not done / still open. */
export function MonthTracker({ month }: { month: Date }) {
  const todos = usePlanner((s) => s.todos);
  const days = usePlanner((s) => s.days);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [edit, setEdit] = useState<Todo | null>(null);

  const all = monthTodos(todos, month);
  const done = all.filter((t) => t.done);
  const missed = all.filter((t) => t.missed);
  const rest = all.filter((t) => !t.done && !t.missed);
  const pct = all.length ? Math.round((done.length / all.length) * 100) : 0;

  const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const prayers = Object.entries(days)
    .filter(([k]) => k.startsWith(prefix))
    .reduce((n, [, d]) => n + PRAYERS.filter((p) => d.prayers?.[p.id]).length, 0);

  const list = filter === 'done' ? done : filter === 'missed' ? missed : filter === 'open' ? rest : all;
  const FILTERS: { id: Filter; label: string; n: number }[] = [
    { id: 'all', label: 'الكل', n: all.length },
    { id: 'done', label: 'أنجزت', n: done.length },
    { id: 'missed', label: 'لم أنجز', n: missed.length },
    { id: 'open', label: 'متبقية', n: rest.length },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-[28px] bg-white p-4 text-start shadow-[0_18px_40px_-30px_rgba(137,66,254,0.6)] transition-transform active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <ProgressRing value={pct} size={64} stroke={6} track="#EEE9FF" />
            <span className="absolute inset-0 flex items-center justify-center text-[15px] font-semibold text-cocoa">{fmt(pct)}٪</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-ink-faint">متتبع الشهر</p>
            <p className="text-[17px] font-semibold text-cocoa">{monthLabel(month)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-medium">
              <Stat tone="ok" icon={<Check size={12} strokeWidth={3} />} n={done.length} label="أنجزت" />
              <Stat tone="no" icon={<X size={12} strokeWidth={3} />} n={missed.length} label="لم أنجز" />
              <Stat tone="open" icon={<Clock size={12} />} n={rest.length} label="متبقية" />
            </div>
          </div>
          <ChevronLeft size={20} className="shrink-0 text-ink-faint" />
        </div>
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title={`متابعة ${monthLabel(month)}`} subtitle={`${fmt(all.length)} مهمة · ${fmt(prayers)} صلاة مسجّلة`}>
        <div className="mb-4 grid grid-cols-3 gap-2 text-center">
          <Big tone="ok" n={done.length} label="أنجزت" />
          <Big tone="no" n={missed.length} label="لم أنجز" />
          <Big tone="open" n={rest.length} label="متبقية" />
        </div>
        <div role="tablist" aria-label="تصفية المهام" className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              type="button"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cx('shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors', filter === f.id ? 'bg-brand text-white' : 'bg-sand-soft text-ink-muted')}
            >
              {f.label} <span className="opacity-70">{fmt(f.n)}</span>
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-ink-faint">{all.length ? 'لا مهام في هذا القسم.' : 'لم تُضف مهام لهذا الشهر بعد.'}</p>
        ) : (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {list.map((t) => (
                <TodoItem key={t.id} todo={t} onEdit={() => setEdit(t)} />
              ))}
            </AnimatePresence>
          </ul>
        )}
        {rest.some((t) => isOverdue(t)) && <p className="mt-4 text-center text-[12px] text-ink-faint">المهام المتأخرة: اضغط ✓ إن أنجزتها أو ✗ إن لم تنجزها.</p>}
      </Sheet>
      <TodoSheet open={!!edit} onClose={() => setEdit(null)} todo={edit} />
    </>
  );
}

const TONE = {
  ok: 'bg-[#E8F6EF] text-[#1E8A5C]',
  no: 'bg-[#FDECEF] text-[#C2334D]',
  open: 'bg-sand-soft text-ink-muted',
};

function Stat({ tone, icon, n, label }: { tone: keyof typeof TONE; icon: React.ReactNode; n: number; label: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5', TONE[tone])}>
      {icon}
      {fmt(n)} {label}
    </span>
  );
}

function Big({ tone, n, label }: { tone: keyof typeof TONE; n: number; label: string }) {
  return (
    <div className={cx('rounded-[20px] py-3', TONE[tone])}>
      <p className="text-[24px] font-semibold leading-none">{fmt(n)}</p>
      <p className="mt-1 text-[12px]">{label}</p>
    </div>
  );
}
