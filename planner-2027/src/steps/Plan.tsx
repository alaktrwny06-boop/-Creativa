import { AnimatePresence, motion } from 'framer-motion';
import { Check, ListPlus, X } from 'lucide-react';
import { Illustration } from '../components/Illustrations';
import { useState } from 'react';
import { CATEGORIES, QUARTERS } from '../lib/content';
import type { Goal, Quarter } from '../lib/types';
import { useStepNav } from '../lib/nav';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { Icon } from '../components/Icon';
import { Button, EmptyState, ProgressRing } from '../components/ui';
import { cx, fmt } from '../lib/utils';

export function Plan() {
  const goals = usePlanner((s) => s.goals);
  const { go } = useStepNav();
  const [tab, setTab] = useState<Quarter>('q1');
  const unassigned = goals.filter((g) => !g.quarter);

  if (goals.length === 0) {
    return (
      <div className="page">
        <StepHeader step="plan" />
        <EmptyState
          art={<Illustration name="goals" className="w-40" />}
          title="لا توجد أهداف لتوزيعها بعد"
          body="الخطة السنوية تُبنى من أهدافك. أضف هدفًا واحدًا على الأقل، ثم عُد إلى هنا لتوزيعه على أرباع السنة."
          action={<Button onClick={() => go('goals')}>الذهاب إلى أهدافي</Button>}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <StepHeader step="plan" />

      {unassigned.length > 0 && (
        <section className="mb-10 rounded-panel border border-dashed border-mocha-soft bg-white/50 p-5 md:p-7" aria-labelledby="unassigned-h">
          <h2 id="unassigned-h" className="text-[15px] font-medium text-cocoa">أهداف تنتظر مكانها في السنة</h2>
          <p className="mt-1 text-[13px] text-ink-faint">اختر الربع الذي ستعمل فيه على كل هدف.</p>
          <ul className="mt-5 space-y-3">
            {unassigned.map((g) => (
              <UnassignedRow key={g.id} goal={g} />
            ))}
          </ul>
        </section>
      )}

      {/* mobile tabs */}
      <div className="mb-5 grid grid-cols-4 gap-1 rounded-full border border-sand bg-sand-soft p-1 md:hidden" role="tablist" aria-label="أرباع السنة">
        {QUARTERS.map((q) => (
          <button
            key={q.id}
            role="tab"
            type="button"
            aria-selected={tab === q.id}
            onClick={() => setTab(q.id)}
            className={cx('h-9 rounded-full text-[13px] transition-all', tab === q.id ? 'bg-white font-medium text-cocoa shadow-sm' : 'text-ink-muted')}
          >
            {q.label.replace('الربع ', '')}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {QUARTERS.map((q) => (
          <QuarterColumn key={q.id} q={q} goals={goals.filter((g) => g.quarter === q.id)} hiddenOnMobile={tab !== q.id} />
        ))}
      </div>
    </div>
  );
}

function UnassignedRow({ goal }: { goal: Goal }) {
  const update = usePlanner((s) => s.updateGoal);
  const cat = CATEGORIES.find((c) => c.id === goal.categoryId);
  return (
    <li className="flex flex-col gap-3 rounded-card bg-white p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sand-soft text-cocoa">
          <Icon name={cat?.icon ?? 'sun'} size={17} />
        </span>
        <span className="truncate text-[14px] text-ink">{goal.title}</span>
      </div>
      <div className="flex gap-1.5" role="group" aria-label={`اختر ربعًا لهدف ${goal.title}`}>
        {QUARTERS.map((q, i) => (
          <button
            key={q.id}
            type="button"
            onClick={() => update(goal.id, { quarter: q.id })}
            title={`${q.label}: ${q.months}`}
            className="h-9 flex-1 rounded-full border border-sand-deep px-3 text-[12px] text-ink-muted transition-colors hover:border-brand hover:bg-brand hover:text-cream sm:flex-none"
          >
            {['الأول', 'الثاني', 'الثالث', 'الرابع'][i]}
          </button>
        ))}
      </div>
    </li>
  );
}

function QuarterColumn({ q, goals, hiddenOnMobile }: { q: (typeof QUARTERS)[number]; goals: Goal[]; hiddenOnMobile: boolean }) {
  const tasks = goals.flatMap((g) => g.tasks);
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return (
    <section className={cx('flex flex-col rounded-panel bg-sand-soft/70 p-3 md:flex', hiddenOnMobile && 'hidden')} aria-label={q.label}>
      <header className="flex items-center gap-3 px-3 pb-4 pt-3">
        <div className="flex-1">
          <h2 className="text-[16px] font-medium text-cocoa">{q.label}</h2>
          <p className="text-[12px] text-ink-faint">{q.months}</p>
        </div>
        <div className="relative" title={tasks.length ? `${fmt(done)} من ${fmt(tasks.length)} خطوات` : 'لا توجد خطوات بعد'}>
          <ProgressRing value={pct} size={40} />
          <span className="absolute inset-0 flex items-center justify-center text-[10px] tabular-nums text-ink-muted">{fmt(pct)}٪</span>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-3">
        <AnimatePresence initial={false}>
          {goals.map((g) => (
            <GoalPlanCard key={g.id} goal={g} />
          ))}
        </AnimatePresence>
        {goals.length === 0 && (
          <p className="flex flex-1 items-center justify-center rounded-card border border-dashed border-sand-deep px-4 py-10 text-center text-[13px] leading-6 text-ink-faint">
            لا أهداف في هذا الربع.
            <br />
            ربع هادئ قد يكون اختيارًا ذكيًا.
          </p>
        )}
      </div>
    </section>
  );
}

function GoalPlanCard({ goal }: { goal: Goal }) {
  const update = usePlanner((s) => s.updateGoal);
  const addTask = usePlanner((s) => s.addTask);
  const updateTask = usePlanner((s) => s.updateTask);
  const removeTask = usePlanner((s) => s.removeTask);
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const cat = CATEGORIES.find((c) => c.id === goal.categoryId);
  const done = goal.tasks.filter((t) => t.done).length;
  const complete = goal.tasks.length > 0 && done === goal.tasks.length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return setAdding(false);
    addTask(goal.id, draft.trim());
    setDraft('');
  };

  return (
    <motion.article layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} className="rounded-card bg-white p-4 shadow-[0_1px_2px_rgba(33,37,41,0.05)]">
      <div className="flex items-start gap-3">
        <span className={cx('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', complete ? 'bg-brand text-white' : 'bg-sand-soft text-cocoa')}>
          {complete ? <Check size={15} /> : <Icon name={cat?.icon ?? 'sun'} size={15} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={cx('text-[14px] font-medium leading-6', complete ? 'text-ink-muted' : 'text-ink')}>{goal.title}</h3>
          <p className="text-[11px] text-ink-faint">{cat?.title}</p>
        </div>
      </div>

      {goal.tasks.length > 0 && (
        <>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-sand-soft" aria-hidden>
            <div className="h-full rounded-full bg-mocha transition-[width] duration-500" style={{ width: `${(done / goal.tasks.length) * 100}%` }} />
          </div>
          <ul className="mt-3 space-y-0.5">
            {goal.tasks.map((t) => (
              <li key={t.id} className="group flex items-start gap-2.5 rounded-lg py-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={t.done}
                  aria-label={t.text}
                  onClick={() => updateTask(goal.id, t.id, { done: !t.done })}
                  className={cx(
                    'mt-[3px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-colors',
                    t.done ? 'border-brand bg-brand text-white' : 'border-sand-deep hover:border-mocha',
                  )}
                >
                  {t.done && <Check size={12} strokeWidth={2.5} />}
                </button>
                <input
                  value={t.text}
                  onChange={(e) => updateTask(goal.id, t.id, { text: e.target.value })}
                  onBlur={(e) => !e.target.value.trim() && removeTask(goal.id, t.id)}
                  aria-label="نص الخطوة"
                  className={cx('min-w-0 flex-1 bg-transparent text-[13px] leading-6 focus:outline-none', t.done ? 'text-ink-faint line-through' : 'text-ink')}
                />
                <button
                  type="button"
                  aria-label="حذف الخطوة"
                  onClick={() => removeTask(goal.id, t.id)}
                  className="mt-0.5 text-ink-faint opacity-60 transition-opacity hover:text-[#C2334D] md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {adding ? (
        <form onSubmit={submit} className="mt-2">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => !draft.trim() && setAdding(false)}
            onKeyDown={(e) => e.key === 'Escape' && setAdding(false)}
            placeholder="خطوة صغيرة، ثم Enter"
            aria-label="خطوة جديدة"
            className="field h-10 py-0 text-[13px]"
          />
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-mocha-ink hover:text-cocoa">
          <ListPlus size={14} />
          {goal.tasks.length ? 'إضافة خطوة' : 'قسّم الهدف إلى خطوات'}
        </button>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-sand pt-3">
        <label className="text-[11px] text-ink-faint" htmlFor={`mv-${goal.id}`}>
          نقل إلى
        </label>
        <select
          id={`mv-${goal.id}`}
          value={goal.quarter ?? ''}
          onChange={(e) => update(goal.id, { quarter: (e.target.value || null) as Quarter | null })}
          className="rounded-full bg-transparent px-2 py-1 text-[12px] text-ink-muted hover:bg-sand-soft focus:outline-none"
        >
          {QUARTERS.map((q) => (
            <option key={q.id} value={q.id}>
              {q.label}
            </option>
          ))}
          <option value="">بدون ربع</option>
        </select>
      </div>
    </motion.article>
  );
}
