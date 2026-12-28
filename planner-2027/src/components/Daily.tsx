import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, Lock, RotateCcw, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PrayerId, Settings } from '../lib/types';
import { ADHKAR, ADHKAR_META, adhkarProgress } from '../lib/adhkar';
import { burst } from '../lib/celebrate';
import { MOODS, VENT_PROMPTS, mood as moodOf } from '../lib/moods';
import { haptic } from '../lib/native';
import { PRAYERS, currentPrayer, formatTime, prayerTimes } from '../lib/prayer';
import { usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { BeadsArt, MoodFace, NotebookArt, PrayerGlyph, SunMoon } from './Art';
import { Sheet, useToast } from './Overlay';
import { Segmented } from './ui';

/* ---------------- Prayers ---------------- */

export function PrayerRow({ dayKey, settings, now, isToday = true }: { dayKey: string; settings: Settings; now: Date; isToday?: boolean }) {
  const prayers = usePlanner((s) => s.days[dayKey]?.prayers);
  const setPrayer = usePlanner((s) => s.setPrayer);
  const toast = useToast();
  const times = useMemo(() => prayerTimes(settings, now), [settings, now]);
  const cur = isToday ? currentPrayer(settings, now) : null;

  const toggle = (id: PrayerId, el: HTMLElement) => {
    const next = !prayers?.[id];
    setPrayer(dayKey, id, next);
    if (!next) return haptic('light');
    haptic('success');
    const count = PRAYERS.filter((p) => (p.id === id ? next : prayers?.[p.id])).length;
    if (count === 5) {
      burst(null, true);
      toast({ message: 'صليت الصلوات الخمس اليوم، تقبّل الله منك!', tone: 'cheer' });
    } else {
      burst(el);
      toast({ message: `تقبّل الله صلاة ${PRAYERS.find((p) => p.id === id)!.name}`, tone: 'cheer' });
    }
  };

  return (
    <ul className="grid grid-cols-5 gap-1.5">
      {PRAYERS.map((p) => {
        const done = !!prayers?.[p.id];
        const isCur = cur === p.id && !done;
        const upcoming = isToday && times[p.id] > now;
        return (
          <li key={p.id}>
            <button
              type="button"
              aria-pressed={done}
              aria-label={`${p.name} ${formatTime(times[p.id], settings)}${done ? '، صلّيتها' : ''}`}
              onClick={(e) => toggle(p.id, e.currentTarget)}
              className={cx(
                'relative flex w-full flex-col items-center gap-1.5 rounded-full px-1 pb-4 pt-2.5 transition-all active:scale-95',
                done ? 'bg-brand text-white shadow-[0_12px_24px_-14px_rgba(137,66,254,0.9)]' : isCur ? 'bg-white ring-2 ring-sun' : 'bg-white/70',
              )}
            >
              <PrayerGlyph id={p.id} done={done} size={36} />
              <span className={cx('text-[13px] font-semibold', done ? 'text-white' : 'text-cocoa')}>{p.name}</span>
              <span className={cx('text-[11px] tabular-nums', done ? 'text-white/75' : upcoming ? 'text-ink-muted' : 'text-ink-faint')}>{formatTime(times[p.id], settings)}</span>
              <AnimatePresence>
                {done && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-1 left-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-sun text-cocoa"
                  >
                    <Check size={12} strokeWidth={3.4} />
                  </motion.span>
                )}
              </AnimatePresence>
              {isCur && <span className="absolute -top-2 rounded-full bg-sun px-1.5 text-[9px] font-semibold text-cocoa">الآن</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------- Adhkar ---------------- */

export function AdhkarCard({ dayKey, which }: { dayKey: string; which: 'morning' | 'evening' }) {
  const counts = usePlanner((s) => s.days[dayKey]?.adhkar);
  const [open, setOpen] = useState<null | 'morning' | 'evening'>(null);
  const { done, total } = adhkarProgress(counts?.[which], which);
  const complete = done === total;
  const meta = ADHKAR_META[which];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(which)}
        className={cx('relative flex w-full items-center gap-4 overflow-hidden rounded-[28px] p-4 text-start', complete ? 'bg-brand text-white' : 'bg-white')}
      >
        <BeadsArt className="w-[76px] shrink-0" progress={done / total} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[16px] font-semibold">
            <SunMoon evening={which === 'evening'} size={18} />
            {meta.title}
          </span>
          <span className={cx('mt-0.5 block text-[12px]', complete ? 'text-white/75' : 'text-ink-faint')}>{complete ? 'أتممتها اليوم، جزاك الله خيرًا' : meta.hint}</span>
          <span className="mt-2.5 flex items-center gap-2">
            <span className={cx('h-1.5 flex-1 overflow-hidden rounded-full', complete ? 'bg-white/25' : 'bg-brand-tint')}>
              <span className={cx('block h-full rounded-full transition-all', complete ? 'bg-sun' : 'bg-brand')} style={{ width: `${(done / total) * 100}%` }} />
            </span>
            <span className={cx('text-[12px] tabular-nums', complete ? 'text-white' : 'text-ink-muted')}>
              {fmt(done)}/{fmt(total)}
            </span>
          </span>
        </span>
        <ChevronLeft size={18} className={complete ? 'text-white/70' : 'text-ink-faint'} />
      </button>
      <AdhkarSheet open={!!open} which={open ?? which} onWhich={setOpen} dayKey={dayKey} onClose={() => setOpen(null)} />
    </>
  );
}

function AdhkarSheet({ open, which, onWhich, dayKey, onClose }: { open: boolean; which: 'morning' | 'evening'; onWhich: (w: 'morning' | 'evening') => void; dayKey: string; onClose: () => void }) {
  const counts = usePlanner((s) => s.days[dayKey]?.adhkar?.[which]);
  const setDhikr = usePlanner((s) => s.setDhikr);
  const toast = useToast();
  const list = ADHKAR[which];
  const { done, total } = adhkarProgress(counts, which);

  const tap = (id: string, target: number, el: HTMLElement) => {
    const c = counts?.[id] ?? 0;
    if (c >= target) return;
    const next = c + 1;
    setDhikr(dayKey, which, id, next);
    if (next < target) return haptic('light');
    haptic('success');
    const all = list.every((d) => (d.id === id ? next : counts?.[d.id] ?? 0) >= d.count);
    if (all) {
      burst(null, true);
      toast({ message: `أتممت ${ADHKAR_META[which].title}، حفظك الله.`, tone: 'cheer' });
    } else burst(el);
  };

  return (
    <Sheet open={open} onClose={onClose} title={ADHKAR_META[which].title} subtitle={`${fmt(done)} من ${fmt(total)} · اضغط على الذكر لتعدّ`} icon={<SunMoon evening={which === 'evening'} size={24} />}>
      <div className="sticky top-0 z-10 -mx-1 bg-cream px-1 pb-3">
        <Segmented
          name="الأذكار"
          value={which}
          onChange={onWhich}
          options={[
            { id: 'morning', label: 'أذكار الصباح' },
            { id: 'evening', label: 'أذكار المساء' },
          ]}
        />
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-tint">
          <motion.div className="h-full rounded-full bg-brand" initial={false} animate={{ width: `${(done / total) * 100}%` }} />
        </div>
      </div>
      <ul className="space-y-3 pb-4">
        {list.map((d) => {
          const c = counts?.[d.id] ?? 0;
          const complete = c >= d.count;
          return (
            <li key={d.id}>
              <motion.button
                type="button"
                whileTap={complete ? undefined : { scale: 0.98 }}
                onClick={(e) => tap(d.id, d.count, e.currentTarget)}
                aria-label={`${d.note ?? 'ذكر'}، ${fmt(c)} من ${fmt(d.count)}`}
                className={cx('w-full rounded-[24px] p-5 text-start transition-colors', complete ? 'bg-brand-tint' : 'bg-white shadow-[0_8px_24px_-18px_rgba(33,37,41,0.35)]')}
              >
                {d.note && <span className="mb-2 inline-block rounded-full bg-sun-tint px-2.5 py-0.5 text-[11px] font-medium text-sun-ink">{d.note}</span>}
                <p className={cx('text-[17px] leading-[2.1]', complete ? 'text-ink-muted' : 'text-cocoa')}>{d.text}</p>
                <span className="mt-3 flex items-center justify-between">
                  <span className="text-[12px] text-ink-faint">{d.count === 1 ? 'مرة واحدة' : d.count === 3 ? 'ثلاث مرات' : d.count === 7 ? 'سبع مرات' : `${fmt(d.count)} مرة`}</span>
                  <span
                    className={cx(
                      'flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-3 text-[14px] font-semibold tabular-nums',
                      complete ? 'bg-brand text-white' : 'bg-brand-tint text-brand',
                    )}
                  >
                    {complete ? <Check size={18} strokeWidth={3} /> : `${fmt(c)}/${fmt(d.count)}`}
                  </span>
                </span>
              </motion.button>
              {c > 0 && (
                <button type="button" onClick={() => setDhikr(dayKey, which, d.id, 0)} className="ms-3 mt-1 inline-flex items-center gap-1 text-[11px] text-ink-faint hover:text-brand">
                  <RotateCcw size={11} />
                  إعادة العدّ
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="pb-2 text-center text-[11px] text-ink-faint">المصدر: حصن المسلم</p>
    </Sheet>
  );
}

/* ---------------- Mood ---------------- */

export function MoodPicker({ dayKey }: { dayKey: string }) {
  const day = usePlanner((s) => s.days[dayKey]);
  const updateDay = usePlanner((s) => s.updateDay);
  const current = moodOf(day?.mood);
  return (
    <div>
      <div className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-6 md:gap-0 md:overflow-visible md:px-0">
        {MOODS.map((m) => {
          const active = day?.mood === m.id;
          return (
            <motion.button
              key={m.id}
              type="button"
              aria-pressed={active}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                haptic('light');
                updateDay(dayKey, { mood: active ? undefined : m.id });
              }}
              className="flex min-w-[60px] flex-1 flex-col items-center gap-1.5 rounded-[22px] py-2.5 transition-colors md:min-w-0"
              style={{ background: active ? m.soft : 'transparent' }}
            >
              <motion.span animate={{ scale: active ? 1.12 : 1, y: active ? -2 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>
                <MoodFace id={m.id} color={m.color} size={46} active={!day?.mood || active} />
              </motion.span>
              <span className={cx('text-[12px]', active ? 'font-semibold text-cocoa' : 'text-ink-muted')}>{m.label}</span>
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence initial={false}>
        {current && (
          <motion.div key={current.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-2 rounded-[22px] p-4" style={{ background: current.soft }}>
              <p className="text-[14px] font-medium leading-7 text-cocoa">{current.reply}</p>
              <input
                value={day?.moodNote ?? ''}
                onChange={(e) => updateDay(dayKey, { moodNote: e.target.value })}
                maxLength={140}
                placeholder="ما السبب؟ (اختياري)"
                aria-label="سبب الشعور"
                className="mt-2 h-11 w-full rounded-2xl bg-white/80 px-4 text-[14px] outline-none placeholder:text-ink-faint focus:bg-white"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- Venting ---------------- */

export function VentCard({ dayKey }: { dayKey: string }) {
  const vent = usePlanner((s) => s.days[dayKey]?.vent ?? '');
  const updateDay = usePlanner((s) => s.updateDay);
  const [draft, setDraft] = useState(vent);
  const [prompt, setPrompt] = useState(() => VENT_PROMPTS[new Date().getDate() % VENT_PROMPTS.length]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const [saved, setSaved] = useState(false);

  useEffect(() => setDraft(vent), [dayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (v: string) => {
    setDraft(v);
    setSaved(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      updateDay(dayKey, { vent: v });
      setSaved(true);
    }, 600);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-white">
      <div className="flex items-start gap-3 px-5 pt-5">
        <NotebookArt className="-mt-1 w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-ink-faint">سؤال يساعدك على البدء</p>
          <button
            type="button"
            onClick={() => setPrompt(VENT_PROMPTS[(VENT_PROMPTS.indexOf(prompt) + 1) % VENT_PROMPTS.length])}
            className="group mt-0.5 flex items-start gap-1.5 text-start text-[15px] font-medium leading-7 text-cocoa"
          >
            {prompt}
            <Shuffle size={14} className="mt-2 shrink-0 text-brand opacity-60 group-hover:opacity-100" aria-label="سؤال آخر" />
          </button>
        </div>
      </div>
      <textarea
        value={draft}
        onChange={(e) => onChange(e.target.value)}
        rows={5}
        placeholder="اكتب ما في قلبك…"
        aria-label="فضفضة"
        className="paper mt-2 block w-full resize-none bg-transparent px-5 pb-2 text-[15px] text-ink outline-none placeholder:text-ink-faint"
      />
      <p className="flex items-center justify-between gap-2 border-t border-sand-soft px-5 py-3 text-[12px] text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <Lock size={12} />
          ما تكتبه هنا خاص بك وحدك
        </span>
        <span className={cx('transition-opacity', saved ? 'opacity-100' : 'opacity-0')}>حُفظ</span>
      </p>
    </div>
  );
}
