import { motion } from 'framer-motion';
import { CalendarDays, Check, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { TaskPeriod, Todo } from '../lib/types';
import { defaultDue, endOfMonth, endOfWeek, inPeriod, isOverdue, parseKey, relativeDay, shiftAnchor, today, toKey } from '../lib/dates';
import { burst } from '../lib/celebrate';
import { haptic } from '../lib/native';
import { ALL_DONE, TASK_DONE, pick } from '../lib/phrases';
import { usePlanner } from '../store/planner';
import { cx } from '../lib/utils';
import { Sheet, useToast } from './Overlay';
import { Button, Field, Segmented, TextInput } from './ui';

export const PERIODS: { id: TaskPeriod; label: string; noun: string }[] = [
  { id: 'daily', label: 'يومية', noun: 'اليوم' },
  { id: 'weekly', label: 'أسبوعية', noun: 'الأسبوع' },
  { id: 'monthly', label: 'شهرية', noun: 'الشهر' },
];

/** Toggle with feedback: haptics, confetti, a positive phrase, and a bigger cheer when the period is cleared. */
export function useToggleTodo() {
  const toggle = usePlanner((s) => s.toggleTodo);
  const toast = useToast();
  return (todo: Todo, el?: HTMLElement | null) => {
    const done = toggle(todo.id);
    if (!done) {
      haptic('light');
      return;
    }
    haptic('success');
    const anchor = parseKey(todo.date);
    const bucket = usePlanner.getState().todos.filter((t) => inPeriod(t, todo.period, anchor));
    if (bucket.length > 1 && bucket.every((t) => t.done)) {
      burst(null, true);
      toast({ message: ALL_DONE[todo.period], tone: 'cheer' });
    } else {
      burst(el);
      toast({ message: pick(TASK_DONE), tone: 'cheer' });
    }
  };
}

/** ✗: mark a task as not done (tapping again clears it). */
export function useMissTodo() {
  const setStatus = usePlanner((s) => s.setTodoStatus);
  const toast = useToast();
  return (todo: Todo) => {
    haptic('light');
    if (todo.missed) {
      setStatus(todo.id, null);
      return;
    }
    setStatus(todo.id, 'missed');
    toast({ message: 'سجّلناها كغير منجزة. لا بأس، المهم تكمل.', action: { label: 'تراجع', run: () => setStatus(todo.id, null) } });
  };
}

export function TodoItem({ todo, onEdit, showDate = true, extra }: { todo: Todo; onEdit: () => void; showDate?: boolean; extra?: React.ReactNode }) {
  const toggle = useToggleTodo();
  const miss = useMissTodo();
  const overdue = isOverdue(todo);
  const due = parseKey(todo.date);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      transition={{ duration: 0.22 }}
      className="flex items-center gap-3 rounded-[22px] bg-white py-3 pe-3 ps-4 shadow-[0_8px_24px_-20px_rgba(33,37,41,0.5)]"
    >
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-start">
        <span className={cx('block text-[15px] leading-6 transition-colors', todo.done ? 'text-ink-faint line-through decoration-sand-deep' : todo.missed ? 'text-[#C2334D]/80' : 'text-ink')}>{todo.title}</span>
        {(showDate || overdue || todo.missed) && (
          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px]">
            {showDate && (
              <span className="inline-flex items-center gap-1 text-ink-faint">
                <CalendarDays size={12} />
                {relativeDay(due)}
              </span>
            )}
            {overdue && <span className="rounded-full bg-[#FDECEF] px-2 py-0.5 font-medium text-[#C2334D]">متأخرة</span>}
            {todo.missed && <span className="rounded-full bg-[#FDECEF] px-2 py-0.5 font-medium text-[#C2334D]">لم تُنجز</span>}
          </span>
        )}
      </button>
      {extra}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          aria-pressed={todo.done}
          aria-label={todo.done ? `إلغاء إنجاز «${todo.title}»` : `أنجزت «${todo.title}»`}
          onClick={(e) => toggle(todo, e.currentTarget)}
          className={cx(
            'flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-90',
            todo.done ? 'bg-[#22A06B] text-white shadow-[0_6px_14px_-6px_rgba(34,160,107,0.7)]' : 'bg-[#E8F6EF] text-[#22A06B] hover:bg-[#D3EFE1]',
          )}
        >
          <Check size={18} strokeWidth={3} />
        </button>
        <button
          type="button"
          aria-pressed={!!todo.missed}
          aria-label={todo.missed ? `إلغاء «لم تُنجز» عن «${todo.title}»` : `لم أنجز «${todo.title}»`}
          onClick={() => miss(todo)}
          className={cx(
            'flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-90',
            todo.missed ? 'bg-[#E5484D] text-white shadow-[0_6px_14px_-6px_rgba(229,72,77,0.7)]' : 'bg-[#FDECEF] text-[#E5484D] hover:bg-[#FAD9DF]',
          )}
        >
          <X size={18} strokeWidth={3} />
        </button>
      </div>
    </motion.li>
  );
}

/** Add or edit a task. */
export function TodoSheet({ open, onClose, todo, period = 'daily', anchor = today() }: { open: boolean; onClose: () => void; todo?: Todo | null; period?: TaskPeriod; anchor?: Date }) {
  return (
    <Sheet open={open} onClose={onClose} title={todo ? 'تعديل المهمة' : 'مهمة جديدة'} subtitle={todo ? undefined : 'اكتب المهمة، واختر نوعها وتاريخها.'}>
      {open && <TodoForm key={todo?.id ?? 'new'} todo={todo ?? undefined} period={period} anchor={anchor} onDone={onClose} />}
    </Sheet>
  );
}

function TodoForm({ todo, period: initialPeriod, anchor, onDone }: { todo?: Todo; period: TaskPeriod; anchor: Date; onDone: () => void }) {
  const add = usePlanner((s) => s.addTodo);
  const update = usePlanner((s) => s.updateTodo);
  const remove = usePlanner((s) => s.removeTodo);
  const restore = usePlanner((s) => s.restoreTodo);
  const toast = useToast();
  const [title, setTitle] = useState(todo?.title ?? '');
  const [period, setPeriod] = useState<TaskPeriod>(todo?.period ?? initialPeriod);
  const [date, setDate] = useState(todo?.date ?? toKey(defaultDue(initialPeriod, anchor)));
  const [error, setError] = useState('');

  const now = today();
  const quick: { label: string; date: Date }[] =
    period === 'daily'
      ? [{ label: 'اليوم', date: now }, { label: 'غدًا', date: shiftAnchor('daily', now, 1) }]
      : period === 'weekly'
        ? [{ label: 'هذا الأسبوع', date: endOfWeek(now) }, { label: 'الأسبوع القادم', date: endOfWeek(shiftAnchor('weekly', now, 1)) }]
        : [{ label: 'هذا الشهر', date: endOfMonth(now) }, { label: 'الشهر القادم', date: endOfMonth(shiftAnchor('monthly', now, 1)) }];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('اكتب عنوان المهمة.');
      return;
    }
    const payload = { title: title.trim(), period, date: date || toKey(defaultDue(period, anchor)) };
    if (todo) update(todo.id, payload);
    else add(payload);
    haptic('light');
    toast({ message: todo ? 'تم حفظ التعديلات' : 'أُضيفت المهمة' });
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <Field label="المهمة" htmlFor="todo-title" error={error}>
        <TextInput id="todo-title" data-autofocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="مثلًا: مراجعة ميزانية الشهر" aria-invalid={!!error} />
      </Field>
      <Field label="نوع المهمة">
        <Segmented
          name="نوع المهمة"
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setDate(toKey(defaultDue(p, date ? parseKey(date) : anchor)));
          }}
          options={PERIODS.map((p) => ({ id: p.id, label: p.label }))}
        />
      </Field>
      <Field label={period === 'daily' ? 'التاريخ' : 'تاريخ الاستحقاق'} htmlFor="todo-date" hint={date ? `الموعد: ${relativeDay(parseKey(date))}` : undefined}>
        <div className="flex flex-wrap gap-2 pb-1">
          {quick.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => setDate(toKey(q.date))}
              className={cx('rounded-full px-3.5 py-1.5 text-[13px] transition-colors', date === toKey(q.date) ? 'bg-brand text-white' : 'bg-sand-soft text-ink-muted hover:text-cocoa')}
            >
              {q.label}
            </button>
          ))}
        </div>
        <TextInput id="todo-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="text-start" />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" className="flex-1">
          {todo ? 'حفظ التعديلات' : 'إضافة المهمة'}
        </Button>
        {todo && (
          <Button
            variant="secondary"
            aria-label="حذف المهمة"
            className="!px-4 hover:!border-[#C2334D] hover:!bg-[#FDECEF] hover:!text-[#C2334D]"
            onClick={() => {
              const r = remove(todo.id);
              onDone();
              if (r) toast({ message: 'حُذفت المهمة', action: { label: 'تراجع', run: () => restore(r.todo, r.index) } });
            }}
          >
            <Trash2 size={17} />
          </Button>
        )}
      </div>
    </form>
  );
}
