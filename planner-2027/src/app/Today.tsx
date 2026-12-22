import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, Flame, Plus } from 'lucide-react';
import { useState } from 'react';
import type { Route, Todo } from '../lib/types';
import { dayLabel, inPeriod, isOverdue, today, toKey } from '../lib/dates';
import { habitStats } from '../lib/habits';
import { quoteOfDay } from '../lib/phrases';
import { completion, usePlanner } from '../store/planner';
import { haptic } from '../lib/native';
import { countLabel, cx, fmt } from '../lib/utils';
import { HabitToggle } from '../components/HabitToggle';
import { Icon } from '../components/Icon';
import { Illustration } from '../components/Illustrations';
import { LogoMark } from '../components/Logo';
import { TodoItem, TodoSheet } from '../components/Todos';
import { ProgressRing } from '../components/ui';
import { LinkButton, SectionTitle } from './AppHeader';
import { openTasks } from './Tasks';

const daysWord = (n: number) => countLabel(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا');

function yearLine(now: Date) {
  const y = now.getFullYear();
  if (y < 2027) {
    const left = Math.ceil((new Date(2027, 0, 1).getTime() - now.getTime()) / 86400000);
    return `باقٍ على 2027: ${daysWord(left)}`;
  }
  if (y === 2027) {
    const day = Math.floor((now.getTime() - new Date(2027, 0, 1).getTime()) / 86400000) + 1;
    return `اليوم ${fmt(day)} من 365 في 2027`;
  }
  return 'اكتملت 2027، فما الحلم القادم؟';
}

export function Today({ go }: { go: (r: Route) => void }) {
  const d = usePlanner();
  const addTodo = usePlanner((s) => s.addTodo);
  const now = today();
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<Todo | null>(null);

  const todays = d.todos.filter((t) => inPeriod(t, 'daily', now));
  const overdue = d.todos.filter((t) => isOverdue(t));
  const habitsToday = d.habits.filter((h) => h.days.includes(now.getDay()));
  const habitDone = habitsToday.filter((h) => h.log[toKey(now)] === true).length;
  const taskDone = todays.filter((t) => t.done).length;
  const total = todays.length + habitsToday.length;
  const doneAll = taskDone + habitDone;
  const pct = total ? Math.round((doneAll / total) * 100) : 0;
  const week = d.todos.filter((t) => inPeriod(t, 'weekly', now));
  const month = d.todos.filter((t) => inPeriod(t, 'monthly', now));
  const plan = completion(d);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'صباح الخير' : 'مساء الخير';

  const quickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addTodo({ title: draft.trim(), period: 'daily', date: toKey(now) });
    setDraft('');
    haptic('light');
  };

  return (
    <div className="app-page">
      {/* greeting */}
      <header className="flex items-center justify-between gap-4 pt-4 md:pt-8">
        <div>
          <p className="text-[13px] text-ink-faint">{dayLabel(now)}</p>
          <h1 className="mt-0.5 font-display text-[28px] font-semibold leading-tight text-cocoa md:text-[34px]">
            {greeting}
            {d.name ? `، ${d.name}` : ''}
          </h1>
        </div>
        <button type="button" onClick={() => go('journey')} aria-label="رحلتي" className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sand bg-white shadow-[0_6px_18px_-12px_rgba(137,66,254,0.6)]">
          <LogoMark className="h-7 w-7" />
        </button>
      </header>

      {/* hero */}
      <section className="relative mt-5 overflow-hidden rounded-[30px] bg-brand p-6 text-white shadow-[0_22px_44px_-24px_rgba(137,66,254,0.9)]">
        <div aria-hidden className="absolute -left-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-16 left-24 h-36 w-36 rounded-full bg-sun/25" />
        <div className="relative flex items-center gap-5">
          <div className="relative shrink-0">
            <ProgressRing value={pct} size={92} stroke={9} track="rgba(255,255,255,0.22)" color="#FED728" />
            <span className="absolute inset-0 flex items-center justify-center text-[20px] font-semibold tabular-nums">{fmt(pct)}٪</span>
          </div>
          <div className="min-w-0">
            <p className="text-[13px] text-white/75">إنجاز اليوم</p>
            <p className="mt-1 text-[20px] font-semibold leading-snug">
              {total === 0 ? 'يومك صفحة بيضاء' : doneAll === total ? 'أنجزت كل شيء اليوم!' : `أنجزت ${fmt(doneAll)} من ${fmt(total)}`}
            </p>
            <p className="mt-2 text-[13px] leading-6 text-white/85">{quoteOfDay()}</p>
          </div>
        </div>
        <div className="relative mt-5 inline-flex rounded-full bg-white/15 px-3.5 py-1.5 text-[12px] font-medium">{yearLine(new Date())}</div>
      </section>

      {/* today's tasks */}
      <SectionTitle action={<LinkButton onClick={() => { openTasks('daily'); go('tasks'); }}>عرض الكل</LinkButton>}>مهام اليوم</SectionTitle>
      {overdue.length > 0 && (
        <button type="button" onClick={() => { openTasks('daily'); go('tasks'); }} className="mb-3 flex w-full items-center justify-between rounded-[18px] bg-[#FDECEF] px-4 py-3 text-[13px] font-medium text-[#C2334D]">
          لديك {countLabel(overdue.length, 'مهمة متأخرة', 'مهمتان متأخرتان', 'مهام متأخرة', 'مهمة متأخرة')}
          <ArrowLeft size={16} />
        </button>
      )}
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {todays.map((t) => (
            <TodoItem key={t.id} todo={t} onEdit={() => setEditing(t)} showDate={false} />
          ))}
        </AnimatePresence>
      </ul>
      <form onSubmit={quickAdd} className={cx('flex items-center gap-2 rounded-[20px] border border-dashed border-sand-deep bg-white/70 p-2 ps-4', todays.length > 0 && 'mt-2')}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="أضف مهمة لليوم…"
          aria-label="مهمة جديدة لليوم"
          maxLength={120}
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-faint"
        />
        <button type="submit" aria-label="إضافة" disabled={!draft.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-opacity disabled:opacity-30">
          <Plus size={20} />
        </button>
      </form>

      {/* habits */}
      <SectionTitle action={<LinkButton onClick={() => go('tracker')}>كل العادات</LinkButton>}>عادات اليوم</SectionTitle>
      {habitsToday.length === 0 ? (
        <button type="button" onClick={() => go('tracker')} className="flex w-full items-center gap-4 rounded-[24px] border border-sand bg-white p-4 text-start">
          <Illustration name="habits" className="w-16 shrink-0" />
          <span>
            <span className="block text-[15px] font-semibold text-cocoa">{d.habits.length ? 'لا عادات مجدولة اليوم' : 'ابدأ بعادة واحدة'}</span>
            <span className="mt-0.5 block text-[13px] text-ink-muted">{d.habits.length ? 'استمتع بيومك، وعُد غدًا.' : 'العادات الصغيرة تبني الإنجازات الكبيرة.'}</span>
          </span>
        </button>
      ) : (
        <ul className="space-y-2">
          {habitsToday.map((h) => {
            const s = habitStats(h);
            return (
              <li key={h.id} className="flex items-center gap-3 rounded-[20px] border border-sand bg-white p-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand">
                  <Icon name={h.icon === 'heart' ? 'love' : h.icon} size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] text-ink">{h.name}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-faint">
                    <Flame size={12} className="text-sun-ink" />
                    {s.streak ? `أيام متتالية: ${fmt(s.streak)}` : 'ابدأ سلسلتك اليوم'}
                  </p>
                </div>
                <HabitToggle habit={h} />
              </li>
            );
          })}
        </ul>
      )}

      {/* week & month */}
      <div className="mt-8 grid grid-cols-2 gap-3">
        <MiniCard title="مهام الأسبوع" done={week.filter((t) => t.done).length} total={week.length} onClick={() => { openTasks('weekly'); go('tasks'); }} />
        <MiniCard title="مهام الشهر" done={month.filter((t) => t.done).length} total={month.length} onClick={() => { openTasks('monthly'); go('tasks'); }} tone="sun" />
      </div>

      {/* plan */}
      <button type="button" onClick={() => go(plan >= 100 ? 'summary' : 'journey')} className="mt-3 flex w-full items-center gap-4 rounded-[24px] bg-brand-tint p-4 text-start">
        <Illustration name={plan >= 100 ? 'summary' : 'goals'} className="w-16 shrink-0" bare={false} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-cocoa">{plan >= 100 ? 'خطتك لعام 2027 مكتملة' : 'أكمل خطتك لعام 2027'}</span>
          <span className="mt-1.5 flex items-center gap-2">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${plan}%` }} />
            </span>
            <span className="text-[12px] tabular-nums text-brand-deep">{fmt(plan)}٪</span>
          </span>
        </span>
        <ArrowLeft size={18} className="shrink-0 text-brand" />
      </button>

      <TodoSheet open={!!editing} onClose={() => setEditing(null)} todo={editing} />
    </div>
  );
}

function MiniCard({ title, done, total, onClick, tone = 'brand' }: { title: string; done: number; total: number; onClick: () => void; tone?: 'brand' | 'sun' }) {
  const pct = total ? (done / total) * 100 : 0;
  return (
    <button type="button" onClick={onClick} className="rounded-[24px] border border-sand bg-white p-4 text-start">
      <span className="text-[13px] text-ink-muted">{title}</span>
      <span className="mt-1 block text-[24px] font-semibold tabular-nums text-cocoa">
        {fmt(done)}
        <span className="text-[15px] font-normal text-ink-faint"> / {fmt(total)}</span>
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-sand-soft">
        <span className={cx('block h-full rounded-full', tone === 'sun' ? 'bg-sun' : 'bg-brand')} style={{ width: `${pct}%` }} />
      </span>
    </button>
  );
}
