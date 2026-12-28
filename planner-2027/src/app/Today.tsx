import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookHeart, Flame, HandHeart, ListChecks, MapPin, Plus, Smile, Sparkles } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import type { Route, Todo } from '../lib/types';
import { adhkarSetFor } from '../lib/adhkar';
import { dayLabel, hijriLabel, inPeriod, isOverdue, today, toKey, weekKey } from '../lib/dates';
import { habitStats } from '../lib/habits';
import { cityName, countdown, nextPrayer, prayerTimes, PRAYERS } from '../lib/prayer';
import { quoteOfDay } from '../lib/phrases';
import { useNow } from '../lib/useNow';
import { DEFAULT_TARGET, weekProgress } from '../lib/week';
import { usePlanner } from '../store/planner';
import { haptic } from '../lib/native';
import { countLabel, cx, fmt } from '../lib/utils';
import { GiftArt, SkyScene, dayPhase, skyInk } from '../components/Art';
import { AdhkarCard, MoodPicker, PrayerRow, VentCard } from '../components/Daily';
import { HabitToggle } from '../components/HabitToggle';
import { Icon } from '../components/Icon';
import { TodoItem, TodoSheet } from '../components/Todos';
import { LinkButton } from './AppHeader';
import { openTasks } from './Tasks';

export function Today({ go }: { go: (r: Route) => void }) {
  const d = usePlanner();
  const addTodo = usePlanner((s) => s.addTodo);
  const now = useNow();
  const day = today();
  const key = toKey(day);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<Todo | null>(null);

  const times = useMemo(() => prayerTimes(d.settings, now), [d.settings, now]);
  const phase = dayPhase(now, times);
  const ink = skyInk(phase);
  const next = nextPrayer(d.settings, now);
  const which = adhkarSetFor(now, times.asr);
  const prayed = PRAYERS.filter((p) => d.days[key]?.prayers?.[p.id]).length;

  const todays = d.todos.filter((t) => inPeriod(t, 'daily', day));
  const overdue = d.todos.filter((t) => isOverdue(t));
  const taskDone = todays.filter((t) => t.done).length;
  const habitsToday = d.habits.filter((h) => h.days.includes(day.getDay()));
  const week = weekProgress(d.todos, day);
  const plan = d.weeks[weekKey(day)];
  const target = plan?.target ?? DEFAULT_TARGET;
  const unlocked = week.total > 0 && week.pct >= target;

  const hour = now.getHours();
  const greeting = hour < 4 ? 'مساء الخير' : hour < 12 ? 'صباح الخير' : 'مساء الخير';
  const first = d.name.trim().split(/\s+/)[0];

  const quickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addTodo({ title: draft.trim(), period: 'daily', date: key });
    setDraft('');
    haptic('light');
  };

  return (
    <div>
      {/* ---------- hero scene ---------- */}
      <section className="relative -mt-[env(safe-area-inset-top)] h-[calc(19rem+env(safe-area-inset-top))] overflow-hidden md:mx-10 md:mt-6 md:h-[22rem] md:rounded-[40px] lg:mx-auto lg:w-[calc(100%-5rem)] lg:max-w-5xl xl:h-[24rem] xl:max-w-6xl">
        <SkyScene phase={phase} className="absolute inset-0 h-full w-full" />
        <div className={cx('relative app-page flex h-full flex-col pb-14 pt-[calc(1.25rem+env(safe-area-inset-top))]', ink === 'light' ? 'text-white' : 'text-cocoa')}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={cx('text-[13px] md:text-[15px]', ink === 'light' ? 'text-white/80' : 'text-ink-muted')}>
                {dayLabel(day)} · {hijriLabel(day)}
              </p>
              <h1 className="mt-1 font-display text-[30px] font-semibold leading-tight md:text-[42px]">
                {greeting}
                {first ? `، ${first}` : ''}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => go('journey')}
              aria-label="حسابي"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/90 text-[17px] font-semibold text-brand shadow-[0_8px_20px_-10px_rgba(33,37,41,0.5)]"
            >
              {first ? first[0] : <Sparkles size={18} />}
            </button>
          </div>
          <p className={cx('mt-2 max-w-[14rem] text-[13px] leading-6 md:max-w-sm md:text-[16px] md:leading-8', ink === 'light' ? 'text-white/85' : 'text-ink-muted')}>{quoteOfDay()}</p>
          <div className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white/90 py-1.5 pe-4 ps-1.5 text-[13px] text-cocoa shadow-[0_10px_24px_-14px_rgba(33,37,41,0.6)] backdrop-blur">
            <span className="rounded-full bg-brand px-2.5 py-1 text-[12px] font-semibold text-white">{next.name}</span>
            بعد <b className="font-semibold tabular-nums">{countdown(next.at, now)}</b>
          </div>
        </div>
      </section>

      {/* ---------- content sheet ---------- */}
      <div className="relative -mt-8 rounded-t-[36px] bg-cream pt-6 md:mt-0 md:bg-transparent md:pt-8">
        <div className="app-page space-y-9 md:grid md:grid-cols-2 md:items-start md:gap-x-6 md:gap-y-10 md:space-y-0">
          {!d.name.trim() && <NameCard />}
          {/* prayers */}
          <Block
            wide
            icon={<HandHeart size={18} />}
            title="صلواتي"
            aside={
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-[12px] font-semibold tabular-nums text-brand">{fmt(prayed)}/5</span>
                <button type="button" onClick={() => go('journey')} className="inline-flex items-center gap-1 text-[12px] text-ink-faint hover:text-brand">
                  <MapPin size={12} />
                  {cityName(d.settings)}
                </button>
              </span>
            }
          >
            <PrayerRow dayKey={key} settings={d.settings} now={now} />
          </Block>

          {/* adhkar */}
          <Block icon={<Sparkles size={18} />} title="أذكاري">
            <AdhkarCard dayKey={key} which={which} />
          </Block>

          {/* mood */}
          <Block icon={<Smile size={18} />} title="كيف تشعر اليوم؟">
            <MoodPicker dayKey={key} />
          </Block>

          {/* vent */}
          <Block icon={<BookHeart size={18} />} title="فضفضة">
            <VentCard dayKey={key} />
          </Block>

          {/* tasks */}
          <Block
            icon={<ListChecks size={18} />}
            title="مهامي اليوم"
            aside={
              <LinkButton onClick={() => { openTasks('daily'); go('tasks'); }}>
                {todays.length ? `${fmt(taskDone)} من ${fmt(todays.length)}` : 'التخطيط'}
              </LinkButton>
            }
          >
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
            <form onSubmit={quickAdd} className={cx('flex items-center gap-2 rounded-[22px] bg-white p-2 ps-4 shadow-[0_8px_24px_-20px_rgba(33,37,41,0.5)]', todays.length > 0 && 'mt-2')}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="ما المهمة التي ستنجزها اليوم؟"
                aria-label="مهمة جديدة لليوم"
                maxLength={120}
                className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-faint"
              />
              <button type="submit" aria-label="إضافة" disabled={!draft.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-opacity disabled:opacity-30">
                <Plus size={20} />
              </button>
            </form>
          </Block>

          {/* habits */}
          {habitsToday.length > 0 && (
            <Block icon={<Flame size={18} />} title="عاداتي اليوم" aside={<LinkButton onClick={() => go('tracker')}>كل العادات</LinkButton>}>
              <ul className="space-y-2">
                {habitsToday.map((h) => {
                  const s = habitStats(h);
                  return (
                    <li key={h.id} className="flex items-center gap-3 rounded-[22px] bg-white p-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                        <Icon name={h.icon === 'heart' ? 'love' : h.icon} size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] text-ink">{h.name}</p>
                        <p className="mt-0.5 text-[12px] text-ink-faint">{s.streak ? `أيام متتالية: ${fmt(s.streak)}` : 'ابدأ سلسلتك اليوم'}</p>
                      </div>
                      <HabitToggle habit={h} />
                    </li>
                  );
                })}
              </ul>
            </Block>
          )}

          {/* weekly reward */}
          <button type="button" onClick={() => { openTasks('weekly'); go('tasks'); }} className={cx('relative flex w-full items-center gap-4 overflow-hidden rounded-[28px] p-4 text-start', unlocked ? 'bg-sun-soft' : 'bg-brand-tint')}>
            <GiftArt open={unlocked} className="w-20 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-ink-muted">مكافأة نهاية الأسبوع</span>
              <span className="mt-0.5 block truncate text-[16px] font-semibold text-cocoa">
                {plan?.reward ? plan.reward : 'حدّد مكافأة تحفّزك هذا الأسبوع'}
              </span>
              <span className="mt-2 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                  <span className={cx('block h-full rounded-full', unlocked ? 'bg-sun' : 'bg-brand')} style={{ width: `${Math.min(100, (week.pct / target) * 100)}%` }} />
                </span>
                <span className="text-[12px] tabular-nums text-ink-muted">
                  {unlocked ? 'فُتحت!' : `${fmt(week.pct)}٪ من ${fmt(target)}٪`}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>

      <TodoSheet open={!!editing} onClose={() => setEditing(null)} todo={editing} />
    </div>
  );
}

function Block({ icon, title, aside, children, wide }: { icon: ReactNode; title: string; aside?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <section className={wide ? 'md:col-span-2' : undefined}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-[18px] font-semibold text-cocoa">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand shadow-[0_6px_16px_-10px_rgba(137,66,254,0.7)]">{icon}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** First visit: ask what to call the person, saved on this device. */
function NameCard() {
  const setName = usePlanner((s) => s.setName);
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        setName(value.trim());
        haptic('success');
      }}
      className="rounded-[28px] bg-brand-tint p-4 md:col-span-2"
    >
      <p className="text-[16px] font-semibold text-cocoa">أهلًا بك! وش نناديك؟</p>
      <p className="mt-0.5 text-[13px] text-ink-muted">كل ما تكتبه هنا يُحفظ على جهازك أنت فقط.</p>
      <div className="mt-3 flex gap-2">
        <label htmlFor="first-name" className="sr-only">اسمك</label>
        <input id="first-name" value={value} onChange={(e) => setValue(e.target.value)} maxLength={40} placeholder="اسمك" className="field h-12 min-w-0 flex-1 py-0" />
        <button type="submit" className="h-12 shrink-0 rounded-full bg-brand px-5 text-[15px] font-medium text-white disabled:opacity-50" disabled={!value.trim()}>
          حفظ
        </button>
      </div>
    </form>
  );
}
