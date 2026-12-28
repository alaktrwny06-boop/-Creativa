import { AnimatePresence, motion } from 'framer-motion';
import { Calculator, Camera, ChevronLeft, ChevronRight, Droplet, Leaf, Plus, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { HealthProfile, Meal, MealType, Workout } from '../lib/types';
import { addDays, relativeDay, sameDay, today, toKey } from '../lib/dates';
import { DEFAULT_WEIGHT, FOODS, HEALTHY_TIPS, MEAL_TYPES, WORKOUTS, bmi, dayTotals, estimateBurn, mealType, suggestCalories, workoutKind } from '../lib/health';
import { deleteImage, saveImage } from '../lib/images';
import { haptic } from '../lib/native';
import { usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { useImage } from '../components/BoardTile';
import { Sheet, useToast } from '../components/Overlay';
import { Button, Field, Segmented, TextInput } from '../components/ui';
import { AppHeader } from './AppHeader';

const DAYS = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map((d) => d.slice(0, 3));
const card = 'rounded-[28px] bg-white p-4 shadow-[0_18px_40px_-30px_rgba(137,66,254,0.6)]';
const num = (s: string) => {
  const n = Number(s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫,]/g, '.'));
  return Number.isFinite(n) ? n : NaN;
};

export function Health() {
  const health = usePlanner((s) => s.health);
  const profile = usePlanner((s) => s.healthProfile);
  const updateDay = usePlanner((s) => s.updateHealthDay);
  const [date, setDate] = useState(today());
  const [mealSheet, setMealSheet] = useState<{ meal?: Meal; type?: MealType; preset?: (typeof FOODS)[number] } | null>(null);
  const [workoutSheet, setWorkoutSheet] = useState<{ w?: Workout } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tip] = useState(() => HEALTHY_TIPS[new Date().getDate() % HEALTHY_TIPS.length]);

  const key = toKey(date);
  const day = health[key] ?? {};
  const { eaten, burned, minutes } = dayTotals(day);
  const goal = profile.calorieGoal;
  const waterGoal = profile.waterGoal ?? 8;
  const water = day.water ?? 0;
  const remaining = goal ? goal - eaten + burned : 0;
  const isToday = sameDay(date, today());

  // last 7 days for the chart
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6);
    const t = dayTotals(health[toKey(d)]);
    return { d, ...t };
  });
  const maxCal = Math.max(goal ?? 0, ...week.map((w) => w.eaten), 1);
  const photos = week.flatMap((w) => (health[toKey(w.d)]?.meals ?? []).filter((m) => m.photo).map((m) => ({ ...m, date: w.d })));

  return (
    <div className="app-page">
      <AppHeader
        title="صحتي"
        subtitle="أكلك وتمارينك وماءك، خطوة بخطوة نحو نمط صحي."
        action={
          <button type="button" onClick={() => setProfileOpen(true)} aria-label="احسب احتياجك من السعرات" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-[0_10px_24px_-16px_rgba(137,66,254,0.8)]">
            <Calculator size={20} />
          </button>
        }
      />

      <div className="mb-4 flex items-center justify-between rounded-full bg-white p-1 shadow-[0_10px_30px_-24px_rgba(137,66,254,0.6)]">
        <button type="button" aria-label="اليوم السابق" onClick={() => setDate(addDays(date, -1))} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-brand-tint hover:text-brand">
          <ChevronRight size={20} />
        </button>
        <button type="button" onClick={() => setDate(today())} className="text-[15px] font-semibold text-cocoa" aria-live="polite">
          {relativeDay(date)}
        </button>
        <button type="button" aria-label="اليوم التالي" onClick={() => setDate(addDays(date, 1))} className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-brand-tint hover:text-brand">
          <ChevronLeft size={20} />
        </button>
      </div>

      {/* calories */}
      <div className="md:grid md:grid-cols-2 md:items-stretch md:gap-4">
      <section className="rounded-[32px] p-5 text-white shadow-[0_24px_50px_-28px_rgba(34,160,107,0.9)]" style={{ background: 'linear-gradient(140deg, #3CC08A 0%, #22A06B 50%, #13805A 100%)' }}>
        <div className="flex items-center gap-5">
          <CalorieRing value={goal ? eaten / (goal + burned) : 0} label={goal ? fmt(Math.abs(remaining)) : fmt(eaten)} sub={goal ? (remaining >= 0 ? 'سعرة متبقية' : 'سعرة زيادة') : 'سعرة اليوم'} />
          <div className="min-w-0 flex-1 space-y-2.5 text-[13px]">
            <Line label="أكلت" value={eaten} />
            <Line label="حرقت بالتمارين" value={burned} />
            {goal ? <Line label="هدفك اليومي" value={goal} /> : (
              <button type="button" onClick={() => setProfileOpen(true)} className="rounded-full bg-white/20 px-3 py-1.5 text-[12px] font-medium hover:bg-white/30">
                احسب احتياجك اليومي
              </button>
            )}
          </div>
        </div>
      </section>

      {/* water */}
      <section className={cx(card, 'mt-4 md:mt-0')}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-cocoa">
            <Droplet size={18} className="text-[#3B82F6]" />
            الماء
          </h2>
          <span className="text-[13px] text-ink-faint">
            {fmt(water)} من {fmt(waterGoal)} أكواب
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="أكواب الماء">
          {Array.from({ length: waterGoal }, (_, i) => {
            const full = i < water;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${fmt(i + 1)} أكواب`}
                aria-pressed={full}
                onClick={() => {
                  haptic('light');
                  updateDay(key, { water: water === i + 1 ? i : i + 1 });
                }}
                className="transition-transform active:scale-90"
              >
                <Glass full={full} />
              </button>
            );
          })}
        </div>
      </section>
      </div>

      {/* meals */}
      <h2 className="mb-3 mt-7 text-[17px] font-semibold text-cocoa">وجباتي</h2>
      <div className="space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
        {MEAL_TYPES.map((t) => {
          const list = (day.meals ?? []).filter((m) => m.type === t.id);
          const sum = list.reduce((n, m) => n + m.calories, 0);
          const I = t.icon;
          return (
            <section key={t.id} className={card}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: t.soft, color: t.color }}>
                  <I size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-cocoa">{t.label}</p>
                  <p className="text-[12px] text-ink-faint">{list.length ? `${fmt(sum)} سعرة` : 'لم تُسجّل بعد'}</p>
                </div>
                <button type="button" aria-label={`إضافة إلى ${t.label}`} onClick={() => setMealSheet({ type: t.id })} className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-tint text-brand">
                  <Plus size={18} />
                </button>
              </div>
              {list.length > 0 && (
                <ul className="mt-3 space-y-2">
                  <AnimatePresence initial={false}>
                    {list.map((m) => (
                      <MealRow key={m.id} meal={m} onEdit={() => setMealSheet({ meal: m })} />
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {/* workouts */}
      <div className="mb-3 mt-7 flex items-center justify-between">
        <h2 className="text-[17px] font-semibold text-cocoa">تماريني</h2>
        {minutes > 0 && (
          <span className="text-[13px] text-ink-faint">
            {fmt(minutes)} دقيقة · {fmt(burned)} سعرة
          </span>
        )}
      </div>
      <section className={card}>
        {(day.workouts ?? []).length === 0 ? (
          <p className="py-2 text-center text-[14px] text-ink-faint">{isToday ? 'وش رياضتك اليوم؟ حتى ١٠ دقائق مشي تفرق.' : 'لا تمارين في هذا اليوم.'}</p>
        ) : (
          <ul className="space-y-2">
            {(day.workouts ?? []).map((w) => {
              const k = workoutKind(w.kind);
              const I = k.icon;
              return (
                <li key={w.id}>
                  <button type="button" onClick={() => setWorkoutSheet({ w })} className="flex w-full items-center gap-3 rounded-[18px] p-1 text-start hover:bg-sand-soft/60">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: k.soft, color: k.color }}>
                      <I size={19} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-cocoa">{k.label}</span>
                      <span className="block truncate text-[12px] text-ink-faint">{w.note || `${fmt(w.minutes)} دقيقة`}</span>
                    </span>
                    <span className="text-[13px] font-semibold text-[#E5484D]">{fmt(w.calories)} سعرة</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Button variant="secondary" className="mt-3 w-full" onClick={() => setWorkoutSheet({})}>
          <Plus size={17} />
          أضف تمرين
        </Button>
      </section>

      {/* healthy food ideas */}
      <h2 className="mb-1 mt-7 text-[17px] font-semibold text-cocoa">أفكار أكل صحي</h2>
      <p className="mb-3 flex items-center gap-1.5 text-[13px] text-ink-muted">
        <Leaf size={14} className="text-[#22A06B]" />
        {tip}
      </p>
      <div className="-mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-2">
        {FOODS.filter((f) => f.healthy).map((f) => {
          const t = mealType(f.type);
          return (
            <button
              key={f.name}
              type="button"
              onClick={() => setMealSheet({ preset: f, type: f.type })}
              className="w-[132px] shrink-0 snap-start rounded-[22px] bg-white p-3 text-start shadow-[0_10px_24px_-20px_rgba(33,37,41,0.5)]"
            >
              <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full" style={{ background: t.soft, color: t.color }}>
                <t.icon size={17} />
              </span>
              <span className="block text-[13px] font-medium leading-5 text-cocoa">{f.name}</span>
              <span className="mt-1 block text-[12px] text-ink-faint">{fmt(f.calories)} سعرة</span>
            </button>
          );
        })}
      </div>

      {/* week chart */}
      <h2 className="mb-3 mt-6 text-[17px] font-semibold text-cocoa">أسبوعي</h2>
      <section className={card}>
        <div className="flex h-36 items-end justify-between gap-2" role="img" aria-label="السعرات خلال آخر سبعة أيام">
          {week.map((w) => {
            const h = (w.eaten / maxCal) * 100;
            const over = goal && w.eaten > goal;
            return (
              <div key={toKey(w.d)} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] tabular-nums text-ink-faint">{w.eaten ? fmt(w.eaten) : ''}</span>
                <div className="relative flex h-24 w-full items-end justify-center">
                  {goal ? <span className="absolute inset-x-0 border-t border-dashed border-[#22A06B]/50" style={{ bottom: `${(goal / maxCal) * 100}%` }} /> : null}
                  <motion.span
                    className={cx('w-full max-w-[22px] rounded-full', over ? 'bg-sun' : sameDay(w.d, date) ? 'bg-[#22A06B]' : 'bg-[#BFE8D4]')}
                    initial={false}
                    animate={{ height: `${Math.max(h, w.eaten ? 6 : 3)}%` }}
                  />
                </div>
                <span className={cx('text-[11px]', sameDay(w.d, date) ? 'font-semibold text-cocoa' : 'text-ink-faint')}>{DAYS[w.d.getDay()]}</span>
                {w.minutes > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#E5484D]" title="تمرين" />}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-[12px] text-ink-faint">
          {fmt(week.reduce((n, w) => n + w.minutes, 0))} دقيقة تمرين هذا الأسبوع{goal ? ' · الخط المتقطع هدفك' : ''}
        </p>
      </section>

      {/* photo diary */}
      {photos.length > 0 && (
        <>
          <h2 className="mb-3 mt-7 text-[17px] font-semibold text-cocoa">نظامي بالصور</h2>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((m) => (
              <PhotoTile key={m.id} meal={m} onOpen={() => setMealSheet({ meal: m })} />
            ))}
          </div>
        </>
      )}

      <Sheet open={!!mealSheet} onClose={() => setMealSheet(null)} title={mealSheet?.meal ? 'تعديل الوجبة' : 'وجبة جديدة'}>
        {mealSheet && <MealForm key={mealSheet.meal?.id ?? `new-${mealSheet.preset?.name ?? ''}`} dayKey={mealSheet.meal ? findDay(health, mealSheet.meal.id) ?? key : key} meal={mealSheet.meal} type={mealSheet.type} preset={mealSheet.preset} onDone={() => setMealSheet(null)} />}
      </Sheet>
      <Sheet open={!!workoutSheet} onClose={() => setWorkoutSheet(null)} title={workoutSheet?.w ? 'تعديل التمرين' : 'تمرين جديد'}>
        {workoutSheet && <WorkoutForm key={workoutSheet.w?.id ?? 'new'} dayKey={key} w={workoutSheet.w} weight={profile.weight} onDone={() => setWorkoutSheet(null)} />}
      </Sheet>
      <Sheet open={profileOpen} onClose={() => setProfileOpen(false)} title="احسب احتياجك" subtitle="نحسب السعرات اليومية المناسبة لك حسب معادلة Mifflin-St Jeor.">
        {profileOpen && <ProfileForm profile={profile} onDone={() => setProfileOpen(false)} />}
      </Sheet>
    </div>
  );
}

const findDay = (health: Record<string, { meals?: Meal[] }>, id: string) => Object.keys(health).find((k) => health[k].meals?.some((m) => m.id === id));

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-white/80">{label}</span>
      <span className="font-semibold tabular-nums">{fmt(value)}</span>
    </div>
  );
}

function CalorieRing({ value, label, sub }: { value: number; label: string; sub: string }) {
  const size = 124;
  const r = 52;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="11" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={value > 1 ? '#FED728' : '#fff'} strokeWidth="11" strokeLinecap="round" strokeDasharray={c} initial={false} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[26px] font-semibold leading-none tabular-nums">{label}</span>
        <span className="mt-1 text-[11px] text-white/80">{sub}</span>
      </div>
    </div>
  );
}

function Glass({ full }: { full: boolean }) {
  return (
    <svg width="30" height="38" viewBox="0 0 30 38" aria-hidden>
      <path d="M4 4h22l-2.6 29a3 3 0 0 1-3 2.7H9.6a3 3 0 0 1-3-2.7Z" fill={full ? '#DCEBFF' : '#F3F4F7'} stroke={full ? '#3B82F6' : '#D7DAE0'} strokeWidth="2" strokeLinejoin="round" />
      <motion.path d="M6.4 15h17.2l-1.9 17.6a2 2 0 0 1-2 1.8h-9.4a2 2 0 0 1-2-1.8Z" fill="#3B82F6" initial={false} animate={{ opacity: full ? 1 : 0, scaleY: full ? 1 : 0 }} style={{ transformOrigin: '15px 34px' }} />
    </svg>
  );
}

function Thumb({ id, className }: { id: string; className?: string }) {
  const url = useImage(id);
  return url ? <img src={url} alt="" className={cx('object-cover', className)} /> : <span className={cx('bg-sand-soft', className)} />;
}

function MealRow({ meal, onEdit }: { meal: Meal; onEdit: () => void }) {
  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
      <button type="button" onClick={onEdit} className="flex w-full items-center gap-3 rounded-[18px] bg-sand-soft/50 p-2 pe-3 text-start">
        {meal.photo ? <Thumb id={meal.photo} className="h-11 w-11 shrink-0 rounded-[14px]" /> : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-cocoa">{meal.name}</span>
          {meal.healthy && (
            <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1E8A5C]">
              <Leaf size={11} />
              صحية
            </span>
          )}
        </span>
        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink-muted">{fmt(meal.calories)} سعرة</span>
      </button>
    </motion.li>
  );
}

function PhotoTile({ meal, onOpen }: { meal: Meal & { date: Date }; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="relative aspect-square overflow-hidden rounded-[18px] bg-sand-soft">
      <Thumb id={meal.photo!} className="absolute inset-0 h-full w-full" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2 pt-6 text-start text-[11px] leading-4 text-white">
        {meal.name}
        <span className="block text-white/75">{relativeDay(meal.date)}</span>
      </span>
    </button>
  );
}

function MealForm({ dayKey, meal, type: initialType, preset, onDone }: { dayKey: string; meal?: Meal; type?: MealType; preset?: (typeof FOODS)[number]; onDone: () => void }) {
  const add = usePlanner((s) => s.addMeal);
  const update = usePlanner((s) => s.updateMeal);
  const remove = usePlanner((s) => s.removeMeal);
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<MealType>(meal?.type ?? initialType ?? preset?.type ?? 'breakfast');
  const [name, setName] = useState(meal?.name ?? preset?.name ?? '');
  const [calories, setCalories] = useState(meal ? String(meal.calories) : preset ? String(preset.calories) : '');
  const [healthy, setHealthy] = useState(meal?.healthy ?? preset?.healthy ?? false);
  const [photo, setPhoto] = useState<string | undefined>(meal?.photo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const preview = useImage(photo);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cal = num(calories || '0');
    if (!name.trim()) return setError('اكتب اسم الوجبة.');
    if (!Number.isFinite(cal) || cal < 0) return setError('اكتب السعرات بالأرقام.');
    const payload = { type, name: name.trim(), calories: Math.round(cal), healthy, photo };
    if (meal) update(dayKey, meal.id, payload);
    else add(dayKey, payload);
    haptic('light');
    toast({ message: meal ? 'تم حفظ الوجبة' : healthy ? 'وجبة صحية، كفو!' : 'سُجّلت الوجبة', tone: healthy && !meal ? 'cheer' : undefined });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Segmented name="الوجبة" value={type} onChange={setType} options={MEAL_TYPES.map((m) => ({ id: m.id, label: m.label }))} />

      <div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setBusy(true);
            try {
              setPhoto(await saveImage(f));
            } finally {
              setBusy(false);
            }
          }}
        />
        {preview ? (
          <div className="relative overflow-hidden rounded-[22px]">
            <img src={preview} alt="صورة الوجبة" className="h-48 w-full object-cover" />
            <button type="button" aria-label="إزالة الصورة" onClick={() => setPhoto(undefined)} className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white">
              <X size={17} />
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-[22px] border-2 border-dashed border-sand-deep text-ink-muted hover:border-brand hover:text-brand">
            <Camera size={24} />
            <span className="text-[13px] font-medium">{busy ? 'جارٍ الحفظ…' : 'صوّر وجبتك'}</span>
          </button>
        )}
      </div>

      <Field label="الوجبة" htmlFor="meal-name" error={error}>
        <TextInput id="meal-name" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="مثلًا: سلطة دجاج" />
      </Field>
      {!meal && (
        <div className="-mt-2 flex flex-wrap gap-1.5">
          {FOODS.filter((f) => f.type === type).map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => {
                setName(f.name);
                setCalories(String(f.calories));
                setHealthy(f.healthy);
              }}
              className={cx('rounded-full px-3 py-1 text-[12px]', name === f.name ? 'bg-brand text-white' : 'bg-sand-soft text-ink-muted')}
            >
              {f.name} · {fmt(f.calories)}
            </button>
          ))}
        </div>
      )}
      <Field label="السعرات الحرارية" htmlFor="meal-cal" hint="تقديرية، عدّلها إذا تعرف الرقم الدقيق.">
        <TextInput id="meal-cal" inputMode="numeric" dir="ltr" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="0" className="text-start" />
      </Field>
      <button type="button" aria-pressed={healthy} onClick={() => setHealthy(!healthy)} className={cx('flex w-full items-center gap-3 rounded-[18px] p-3 text-start transition-colors', healthy ? 'bg-[#E8F6EF] text-[#1E8A5C]' : 'bg-sand-soft/70 text-ink-muted')}>
        <Leaf size={19} />
        <span className="flex-1 text-[14px] font-medium">وجبة صحية</span>
        <span className={cx('h-6 w-10 rounded-full p-0.5 transition-colors', healthy ? 'bg-[#22A06B]' : 'bg-sand-deep')}>
          <span className={cx('block h-5 w-5 rounded-full bg-white transition-transform', healthy ? '-translate-x-4' : '')} />
        </span>
      </button>
      <div className="flex gap-3">
        <Button type="submit" className="flex-1" disabled={busy}>
          {meal ? 'حفظ' : 'إضافة الوجبة'}
        </Button>
        {meal && (
          <Button
            variant="secondary"
            aria-label="حذف الوجبة"
            className="!px-4 hover:!border-[#C2334D] hover:!bg-[#FDECEF] hover:!text-[#C2334D]"
            onClick={() => {
              const m = remove(dayKey, meal.id);
              if (m?.photo) deleteImage(m.photo);
              toast({ message: 'حُذفت الوجبة' });
              onDone();
            }}
          >
            <Trash2 size={17} />
          </Button>
        )}
      </div>
    </form>
  );
}

function WorkoutForm({ dayKey, w, weight, onDone }: { dayKey: string; w?: Workout; weight?: number; onDone: () => void }) {
  const add = usePlanner((s) => s.addWorkout);
  const update = usePlanner((s) => s.updateWorkout);
  const remove = usePlanner((s) => s.removeWorkout);
  const toast = useToast();
  const [kind, setKind] = useState(w?.kind ?? 'walk');
  const [minutes, setMinutes] = useState(w ? String(w.minutes) : '30');
  const [calories, setCalories] = useState(w ? String(w.calories) : '');
  const [note, setNote] = useState(w?.note ?? '');
  const [error, setError] = useState('');
  const mins = num(minutes);
  const auto = Number.isFinite(mins) && mins > 0 ? estimateBurn(kind, mins, weight ?? DEFAULT_WEIGHT) : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(mins) || mins <= 0) return setError('اكتب مدة التمرين بالدقائق.');
    const cal = calories ? num(calories) : auto;
    const payload = { kind, minutes: Math.round(mins), calories: Number.isFinite(cal) ? Math.round(cal) : auto, note: note.trim() || undefined };
    if (w) update(dayKey, w.id, payload);
    else add(dayKey, payload);
    haptic('success');
    toast({ message: w ? 'تم حفظ التمرين' : 'عاش! سُجّل تمرينك', tone: w ? undefined : 'cheer' });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="نوع التمرين">
        <div className="grid grid-cols-4 gap-2">
          {WORKOUTS.map((k) => {
            const on = kind === k.id;
            return (
              <button key={k.id} type="button" aria-pressed={on} onClick={() => setKind(k.id)} className={cx('flex flex-col items-center gap-1 rounded-[18px] py-2.5 text-[12px] transition-all', on ? 'bg-brand-tint font-semibold text-brand ring-2 ring-brand' : 'bg-sand-soft/70 text-ink-muted')}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: k.soft, color: k.color }}>
                  <k.icon size={17} />
                </span>
                {k.label}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="المدة (دقيقة)" htmlFor="w-min" error={error}>
        <div className="mb-2 flex gap-1.5">
          {[15, 30, 45, 60].map((m) => (
            <button key={m} type="button" onClick={() => { setMinutes(String(m)); setError(''); }} className={cx('rounded-full px-3.5 py-1.5 text-[13px]', minutes === String(m) ? 'bg-brand text-white' : 'bg-sand-soft text-ink-muted')}>
              {fmt(m)}
            </button>
          ))}
        </div>
        <TextInput id="w-min" inputMode="numeric" dir="ltr" value={minutes} onChange={(e) => { setMinutes(e.target.value); setError(''); }} className="text-start" />
      </Field>
      <Field label="السعرات المحروقة" htmlFor="w-cal" hint={auto ? `تقديرنا: ${fmt(auto)} سعرة${weight ? '' : ' (على وزن ٦٥ كجم، أضف وزنك من الحاسبة لدقة أكثر)'}` : undefined}>
        <TextInput id="w-cal" inputMode="numeric" dir="ltr" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder={auto ? String(auto) : '0'} className="text-start" />
      </Field>
      <Field label="ملاحظة" htmlFor="w-note" optional>
        <TextInput id="w-note" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder="مثلًا: تمارين أرجل" />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" className="flex-1">
          {w ? 'حفظ' : 'إضافة التمرين'}
        </Button>
        {w && (
          <Button variant="secondary" aria-label="حذف التمرين" className="!px-4 hover:!border-[#C2334D] hover:!bg-[#FDECEF] hover:!text-[#C2334D]" onClick={() => { remove(dayKey, w.id); onDone(); }}>
            <Trash2 size={17} />
          </Button>
        )}
      </div>
    </form>
  );
}

function ProfileForm({ profile, onDone }: { profile: HealthProfile; onDone: () => void }) {
  const save = usePlanner((s) => s.updateHealthProfile);
  const [p, setP] = useState<HealthProfile>({ sex: 'f', activity: 'light', goal: 'keep', waterGoal: 8, ...profile });
  const [custom, setCustom] = useState(profile.calorieGoal ? String(profile.calorieGoal) : '');
  const suggestion = suggestCalories(p);
  const b = bmi(p);
  const set = (k: keyof HealthProfile) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = num(e.target.value);
    setP({ ...p, [k]: Number.isFinite(n) && n > 0 ? n : undefined });
  };

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const c = num(custom);
        save({ ...p, calorieGoal: Number.isFinite(c) && c > 0 ? Math.round(c) : suggestion ?? undefined });
        onDone();
      }}
    >
      <Segmented name="الجنس" value={p.sex ?? 'f'} onChange={(sex) => setP({ ...p, sex })} options={[{ id: 'f', label: 'أنثى' }, { id: 'm', label: 'ذكر' }]} />
      <div className="grid grid-cols-3 gap-3">
        <Field label="العمر" htmlFor="hp-age">
          <TextInput id="hp-age" inputMode="numeric" dir="ltr" defaultValue={p.age ?? ''} onChange={set('age')} placeholder="28" className="text-start" />
        </Field>
        <Field label="الطول (سم)" htmlFor="hp-h">
          <TextInput id="hp-h" inputMode="numeric" dir="ltr" defaultValue={p.height ?? ''} onChange={set('height')} placeholder="160" className="text-start" />
        </Field>
        <Field label="الوزن (كجم)" htmlFor="hp-w">
          <TextInput id="hp-w" inputMode="decimal" dir="ltr" defaultValue={p.weight ?? ''} onChange={set('weight')} placeholder="60" className="text-start" />
        </Field>
      </div>
      <Field label="نشاطك اليومي">
        <Segmented name="النشاط" value={p.activity ?? 'light'} onChange={(activity) => setP({ ...p, activity })} options={[{ id: 'low', label: 'قليل' }, { id: 'light', label: 'خفيف' }, { id: 'moderate', label: 'متوسط' }, { id: 'high', label: 'عالي' }]} />
      </Field>
      <Field label="هدفك">
        <Segmented name="الهدف" value={p.goal ?? 'keep'} onChange={(goal) => setP({ ...p, goal })} options={[{ id: 'lose', label: 'أنزل وزن' }, { id: 'keep', label: 'أثبّت' }, { id: 'gain', label: 'أزيد' }]} />
      </Field>

      <div className="rounded-[22px] bg-[#E8F6EF] p-4 text-[#13684A]">
        {suggestion ? (
          <>
            <p className="text-[13px]">احتياجك اليومي التقريبي</p>
            <p className="text-[28px] font-semibold leading-tight">{fmt(suggestion)} سعرة</p>
            {b && <p className="mt-1 text-[13px]">مؤشر كتلة الجسم {fmt(b.value)} · {b.label}</p>}
          </>
        ) : (
          <p className="text-[14px]">اكتب عمرك وطولك ووزنك ونحسب لك احتياجك.</p>
        )}
      </div>
      <Field label="أو حدّد هدفك بنفسك (سعرة)" htmlFor="hp-goal" optional>
        <TextInput id="hp-goal" inputMode="numeric" dir="ltr" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={suggestion ? String(suggestion) : '1800'} className="text-start" />
      </Field>
      <Field label="هدف الماء (أكواب)" htmlFor="hp-water">
        <TextInput id="hp-water" inputMode="numeric" dir="ltr" defaultValue={p.waterGoal ?? 8} onChange={(e) => { const n = num(e.target.value); setP({ ...p, waterGoal: Number.isFinite(n) && n > 0 ? Math.min(16, Math.round(n)) : 8 }); }} className="text-start" />
      </Field>
      <p className="text-[12px] leading-6 text-ink-faint">الأرقام تقديرية للتوعية، وليست بديلًا عن استشارة أخصائي التغذية.</p>
      <Button type="submit" className="w-full">
        حفظ
      </Button>
    </form>
  );
}
