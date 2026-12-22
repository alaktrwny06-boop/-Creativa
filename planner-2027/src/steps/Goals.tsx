import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, MONTHS, PRIORITIES, type Category } from '../lib/content';
import type { Goal } from '../lib/types';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { Icon } from '../components/Icon';
import { Sheet, useToast } from '../components/Overlay';
import { GoalForm } from '../components/GoalForm';
import { Button, IconButton } from '../components/ui';
import { countLabel, cx, fmt } from '../lib/utils';

export function PriorityTag({ p }: { p: Goal['priority'] }) {
  const label = PRIORITIES.find((x) => x.id === p)!.label;
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-full px-2.5 text-[11px]',
        p === 'high' && 'bg-brand text-white',
        p === 'medium' && 'bg-sun-soft text-cocoa',
        p === 'low' && 'border border-sand-deep text-ink-muted',
      )}
    >
      أولوية {label}
    </span>
  );
}

export function Goals() {
  const goals = usePlanner((s) => s.goals);
  const [open, setOpen] = useState<Category | null>(null);
  const total = goals.length;
  const used = new Set(goals.map((g) => g.categoryId)).size;

  return (
    <div className="page">
      <StepHeader step="goals">
        <p className="mt-5 text-[14px] text-ink-faint">
          {total
            ? `${countLabel(total, 'هدف واحد', 'هدفان', 'أهداف', 'هدفًا')} في ${countLabel(used, 'جانب واحد', 'جانبين', 'جوانب', 'جانبًا')}. لا تحتاج أن تملأ كل الجوانب؛ ركّز على ما يهمك.`
            : 'ابدأ بجانب واحد أو اثنين. ثلاثة أهداف واضحة أفضل من عشرة مؤجلة.'}
        </p>
      </StepHeader>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const list = goals.filter((g) => g.categoryId === c.id);
          const has = list.length > 0;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setOpen(c)}
                className={cx(
                  'group flex h-full w-full flex-col rounded-card border p-6 text-start transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift',
                  has ? 'border-brand-soft bg-white' : 'border-sand bg-white/60 hover:bg-white',
                )}
              >
                <div className="flex items-start justify-between">
                  <span className={cx('flex h-11 w-11 items-center justify-center rounded-2xl transition-colors', has ? 'bg-brand text-white' : 'bg-brand-tint text-brand group-hover:bg-brand-soft')}>
                    <Icon name={c.icon} size={20} />
                  </span>
                  {has && <span className="text-[12px] text-mocha-ink">{countLabel(list.length, 'هدف واحد', 'هدفان', 'أهداف', 'هدفًا')}</span>}
                </div>
                <h3 className="mt-5 text-[16px] font-medium text-ink">{c.title}</h3>
                <p className="mt-1 text-[14px] leading-6 text-ink-muted">{c.description}</p>
                {has && (
                  <ul className="mt-4 space-y-1.5 border-t border-sand pt-4">
                    {list.slice(0, 3).map((g) => (
                      <li key={g.id} className="flex items-center gap-2 truncate text-[13px] text-ink">
                        <span className="h-1 w-1 shrink-0 rounded-full bg-mocha" />
                        <span className="truncate">{g.title}</span>
                      </li>
                    ))}
                    {list.length > 3 && <li className="text-[12px] text-ink-faint">و{fmt(list.length - 3)} غيرها</li>}
                  </ul>
                )}
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[13px] font-medium text-cocoa">
                  <Plus size={15} />
                  {has ? 'إدارة الأهداف' : 'إضافة هدف'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <CategorySheet category={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function CategorySheet({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const goals = usePlanner((s) => s.goals);
  const removeGoal = usePlanner((s) => s.removeGoal);
  const restoreGoal = usePlanner((s) => s.restoreGoal);
  const toast = useToast();
  // 'new' | goal id | null
  const [editing, setEditing] = useState<string | null>(null);
  const list = category ? goals.filter((g) => g.categoryId === category.id) : [];
  const formOpen = editing !== null || list.length === 0;

  const close = () => {
    setEditing(null);
    onClose();
  };

  return (
    <Sheet
      open={!!category}
      onClose={close}
      title={category?.title ?? ''}
      subtitle={category?.description}
      icon={category && <Icon name={category.icon} size={22} />}
    >
      {category && (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {list.map((g) =>
              editing === g.id ? (
                <motion.div key={g.id} layout className="rounded-card border border-mocha-soft bg-white p-5">
                  <GoalForm
                    categoryId={category.id}
                    goal={g}
                    example={category.example}
                    onDone={(t) => {
                      setEditing(null);
                      if (t) toast({ message: 'تم حفظ التعديلات' });
                    }}
                  />
                </motion.div>
              ) : (
                <motion.article
                  key={g.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="group rounded-card border border-sand bg-white p-5"
                >
                  <div className="flex items-start gap-3">
                    <h3 className="flex-1 text-[15px] font-medium leading-7 text-ink">{g.title}</h3>
                    <div className="-me-2 -mt-1 flex">
                      <IconButton label="تعديل الهدف" onClick={() => setEditing(g.id)}>
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton
                        label="حذف الهدف"
                        className="hover:!text-[#C2334D]"
                        onClick={() => {
                          const r = removeGoal(g.id);
                          if (r) toast({ message: 'حُذف الهدف', action: { label: 'تراجع', run: () => restoreGoal(r.goal, r.index) } });
                        }}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>
                  {g.why && <p className="mt-2 text-[14px] leading-7 text-ink-muted">{g.why}</p>}
                  {g.outcome && (
                    <p className="mt-2 text-[13px] leading-6 text-ink-muted">
                      <span className="text-ink-faint">النتيجة: </span>
                      {g.outcome}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <PriorityTag p={g.priority} />
                    {g.deadline !== null && (
                      <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-sand px-2.5 text-[11px] text-ink-muted">
                        <CalendarDays size={12} />
                        {MONTHS[g.deadline]} 2027
                      </span>
                    )}
                  </div>
                </motion.article>
              ),
            )}
          </AnimatePresence>

          {formOpen && editing !== null && editing !== 'new' ? null : formOpen ? (
            <div className={cx(list.length > 0 && 'rounded-card border border-mocha-soft bg-white p-5')}>
              {list.length > 0 && <h3 className="mb-5 text-[15px] font-medium text-cocoa">هدف جديد</h3>}
              <GoalForm
                key={list.length}
                categoryId={category.id}
                example={category.example}
                onDone={(t) => {
                  setEditing(null);
                  if (t) toast({ message: 'تم حفظ الهدف' });
                  else if (list.length === 0) close();
                }}
              />
            </div>
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setEditing('new')}>
              <Plus size={16} />
              إضافة هدف آخر
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}
