import { ChevronLeft, ChevronRight, Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { HABIT_ICONS, HABIT_SUGGESTIONS, MONTHS, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/content';
import type { Habit } from '../lib/types';
import { habitStats } from '../lib/habits';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { AppHeader } from '../app/AppHeader';
import { HabitToggle } from '../components/HabitToggle';
import { Icon } from '../components/Icon';
import { StickerCheck } from '../components/Illustrations';
import { Sheet, useToast } from '../components/Overlay';
import { Button, EmptyState, Field, IconButton, TextInput } from '../components/ui';
import { cx, fmt, startOfDay, toKey } from '../lib/utils';

export function daysLabel(days: number[]) {
  if (days.length === 7) return 'كل يوم';
  if (days.length === 5 && [0, 1, 2, 3, 4].every((d) => days.includes(d))) return 'أيام العمل';
  if (days.length === 2 && days.includes(5) && days.includes(6)) return 'نهاية الأسبوع';
  return [...days].sort().map((d) => WEEKDAYS[d]).join('، ');
}

export function Habits({ variant = 'step' }: { variant?: 'step' | 'tab' }) {
  const habits = usePlanner((s) => s.habits);
  const [editing, setEditing] = useState<Habit | 'new' | null>(null);

  return (
    <div className={variant === 'tab' ? 'app-page app-narrow' : 'page'}>
      {variant === 'tab' ? (
        <AppHeader title="العادات" subtitle="سجّل كل يوم: ✓ إن أنجزت العادة، و✗ إن لم تُنجزها." />
      ) : (
        <StepHeader step="habits" />
      )}
      {habits.length === 0 ? (
        <EmptyState
          art={<StickerCheck className="w-14" />}
          title="ابدأ بعادة واحدة"
          body="عادة صغيرة تلتزم بها خير من خمس تتركها بعد أسبوع. اختر شيئًا تستطيع فعله حتى في أكثر أيامك انشغالًا."
          action={
            <Button onClick={() => setEditing('new')}>
              <Plus size={17} />
              إضافة عادة
            </Button>
          }
        />
      ) : (
        <>
          <div className={cx('grid gap-5', variant === 'step' && 'lg:grid-cols-2')}>
            {habits.map((h) => (
              <HabitCard key={h.id} habit={h} onEdit={() => setEditing(h)} />
            ))}
          </div>
          <Button variant="secondary" className="mt-6" onClick={() => setEditing('new')}>
            <Plus size={16} />
            إضافة عادة أخرى
          </Button>
        </>
      )}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'عادة جديدة' : 'تعديل العادة'} subtitle="اختر اسمًا واضحًا والأيام التي تلتزم فيها.">
        {editing && <HabitForm key={editing === 'new' ? 'new' : editing.id} habit={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

function HabitCard({ habit, onEdit }: { habit: Habit; onEdit: () => void }) {
  const toggle = usePlanner((s) => s.toggleHabitDay);
  const remove = usePlanner((s) => s.removeHabit);
  const restore = usePlanner((s) => s.restoreHabit);
  const toast = useToast();
  const stats = habitStats(habit);
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = first.getDay();
  const cells: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  const started = startOfDay(new Date(habit.createdAt));
  const shiftMonth = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <article className="rounded-panel border border-sand bg-white p-5 md:p-7">
      <header className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand">
          <Icon name={habit.icon} size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-medium text-ink">{habit.name}</h3>
          <p className="mt-0.5 text-[13px] text-ink-faint">{daysLabel(habit.days)}</p>
        </div>
        <div className="-me-2 flex">
          <IconButton label="تعديل العادة" onClick={onEdit}>
            <Pencil size={15} />
          </IconButton>
          <IconButton
            label="حذف العادة"
            className="hover:!text-[#C2334D]"
            onClick={() => {
              const r = remove(habit.id);
              if (r) toast({ message: 'حُذفت العادة', action: { label: 'تراجع', run: () => restore(r.habit, r.index) } });
            }}
          >
            <Trash2 size={15} />
          </IconButton>
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="أيام متتالية" value={fmt(stats.streak)} icon={<Flame size={14} />} />
        <Stat label="نسبة الالتزام" value={`${fmt(stats.rate)}٪`} />
        <Stat label="مرات الإنجاز" value={fmt(stats.total)} />
      </dl>

      <div className="mt-5">
        <p className="mb-2 text-[13px] text-ink-muted">
          {stats.today === true ? 'أنجزتها اليوم، أحسنت!' : stats.today === false ? 'سجّلت أنك لم تُنجزها اليوم.' : stats.todayScheduled ? 'هل أنجزتها اليوم؟' : 'اليوم ليس من أيامها، ويمكنك تسجيلها إن أنجزتها.'}
        </p>
        <HabitToggle habit={habit} size="lg" labels />
      </div>

      <div className="mt-6 border-t border-sand pt-5">
        <div className="mb-3 flex items-center justify-between">
          <IconButton label="الشهر السابق" onClick={() => shiftMonth(-1)}>
            <ChevronRight size={17} />
          </IconButton>
          <p className="text-[14px] font-medium text-ink" aria-live="polite">
            {MONTHS[month.getMonth()]} {month.getFullYear()}
          </p>
          <IconButton label="الشهر التالي" onClick={() => shiftMonth(1)}>
            <ChevronLeft size={17} />
          </IconButton>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={`تقويم ${habit.name}`}>
          {WEEKDAYS_SHORT.map((d, i) => (
            <span key={i} className={cx('pb-1 text-[11px]', habit.days.includes(i) ? 'text-ink-muted' : 'text-ink-faint/60')} title={WEEKDAYS[i]}>
              {d}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={`e${i}`} />;
            const key = toKey(d);
            const state = habit.log[key];
            const done = state === true;
            const missed = state === false;
            const scheduled = habit.days.includes(d.getDay());
            const future = d > today;
            const isToday = d.getTime() === today.getTime();
            return (
              <button
                key={key}
                type="button"
                disabled={future}
                onClick={() => toggle(habit.id, key)}
                aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]}${done ? '، أُنجزت' : missed ? '، لم تُنجز' : ''}`}
                className={cx(
                  'relative mx-auto flex aspect-square w-full max-w-[40px] items-center justify-center rounded-full text-[12px] tabular-nums transition-colors',
                  done && scheduled && 'bg-brand text-white',
                  done && !scheduled && 'bg-sun text-cocoa',
                  missed && 'bg-[#FDECEF] text-[#C2334D] line-through',
                  state === undefined && scheduled && !future && 'text-ink hover:bg-sand-soft',
                  state === undefined && !scheduled && 'text-ink-faint/60 hover:bg-sand-soft',
                  future && 'cursor-default text-ink-faint/40 hover:bg-transparent',
                  isToday && state === undefined && 'ring-1 ring-brand',
                )}
              >
                {d.getDate()}
                {scheduled && state === undefined && !future && !isToday && d >= started && <span className="absolute bottom-1 h-0.5 w-0.5 rounded-full bg-mocha" aria-hidden />}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-faint">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand" />أُنجزت ✓</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F4B5C0]" />لم تُنجز ✗</span>
          <span>اضغط على أي يوم لتغيير حالته.</span>
        </div>
      </div>
    </article>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-card bg-sand-soft/70 px-3 py-3">
      <dt className="text-[11px] text-ink-faint">{label}</dt>
      <dd className="mt-1 flex items-center gap-1 font-display text-[22px] font-medium tabular-nums text-cocoa">
        {value}
        {icon && <span className="text-sun-ink">{icon}</span>}
      </dd>
    </div>
  );
}

const PRESETS: { label: string; days: number[] }[] = [
  { label: 'كل يوم', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'أيام العمل', days: [0, 1, 2, 3, 4] },
  { label: 'نهاية الأسبوع', days: [5, 6] },
];

function HabitForm({ habit, onDone }: { habit?: Habit; onDone: () => void }) {
  const add = usePlanner((s) => s.addHabit);
  const update = usePlanner((s) => s.updateHabit);
  const toast = useToast();
  const [name, setName] = useState(habit?.name ?? '');
  const [icon, setIcon] = useState(habit?.icon ?? 'sun');
  const [days, setDays] = useState<number[]>(habit?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const [errors, setErrors] = useState<{ name?: string; days?: string }>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = 'اكتب اسم العادة.';
    if (!days.length) errs.days = 'اختر يومًا واحدًا على الأقل.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (habit) update(habit.id, { name: name.trim(), icon, days });
    else add({ name: name.trim(), icon, days });
    toast({ message: habit ? 'تم حفظ التعديلات' : 'أُضيفت العادة' });
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-7" noValidate>
      <Field label="اسم العادة" htmlFor="habit-name" error={errors.name}>
        <TextInput id="habit-name" data-autofocus value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="مثلًا: قراءة 10 صفحات" aria-invalid={!!errors.name} />
        {!habit && (
          <div className="flex flex-wrap gap-2 pt-1">
            {HABIT_SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => setName(s)} className="rounded-full border border-sand px-3 py-1 text-[12px] text-ink-muted hover:border-mocha hover:text-cocoa">
                {s}
              </button>
            ))}
          </div>
        )}
      </Field>

      <Field label="الأيقونة">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="الأيقونة">
          {HABIT_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              role="radio"
              aria-checked={icon === ic}
              aria-label={ic}
              onClick={() => setIcon(ic)}
              className={cx('flex h-11 w-11 items-center justify-center rounded-2xl border transition-colors', icon === ic ? 'border-brand bg-brand text-white' : 'border-sand bg-white text-cocoa hover:border-mocha')}
            >
              <Icon name={ic === 'heart' ? 'love' : ic} size={18} />
            </button>
          ))}
        </div>
      </Field>

      <Field label="أيام الالتزام" error={errors.days}>
        <div className="flex flex-wrap gap-2 pb-2">
          {PRESETS.map((p) => {
            const active = p.days.length === days.length && p.days.every((d) => days.includes(d));
            return (
              <button key={p.label} type="button" onClick={() => setDays(p.days)} className={cx('rounded-full px-3.5 py-1.5 text-[12px] transition-colors', active ? 'bg-sand text-cocoa' : 'text-ink-muted hover:bg-sand-soft')}>
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="أيام الأسبوع">
          {WEEKDAYS.map((d, i) => {
            const on = days.includes(i);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                aria-label={d}
                onClick={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])}
                className={cx('flex h-11 flex-col items-center justify-center rounded-2xl border text-[13px] transition-colors', on ? 'border-brand bg-brand text-white' : 'border-sand bg-white text-ink-muted hover:border-mocha')}
              >
                {WEEKDAYS_SHORT[i]}
              </button>
            );
          })}
        </div>
      </Field>

      <Button type="submit" className="w-full">
        {habit ? 'حفظ التعديلات' : 'إضافة العادة'}
      </Button>
    </form>
  );
}
