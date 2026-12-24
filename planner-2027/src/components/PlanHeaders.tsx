import { MonthTracker } from './MonthTracker';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Target } from 'lucide-react';
import { useEffect, useState } from 'react';
import { burst } from '../lib/celebrate';
import { monthKey, toKey, weekKey } from '../lib/dates';
import { haptic } from '../lib/native';
import { DEFAULT_TARGET, REWARD_IDEAS, weekProgress } from '../lib/week';
import { usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { GiftArt } from './Art';
import { useToast } from './Overlay';

/** Text that saves itself shortly after typing stops. */
function useDraft(value: string, save: (v: string) => void, dep: string) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [dep]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (draft === value) return;
    const t = setTimeout(() => save(draft), 500);
    return () => clearTimeout(t);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  return [draft, setDraft] as const;
}

function FocusLine({ label, placeholder, value, onSave, dep }: { label: string; placeholder: string; value: string; onSave: (v: string) => void; dep: string }) {
  const [draft, setDraft] = useDraft(value, onSave, dep);
  return (
    <label className="flex items-center gap-3 rounded-[24px] bg-white p-2 ps-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun-soft text-sun-ink">
        <Target size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-ink-faint">{label}</span>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={100} placeholder={placeholder} className="h-7 w-full bg-transparent text-[15px] font-medium text-cocoa outline-none placeholder:font-normal placeholder:text-ink-faint" />
      </span>
    </label>
  );
}

/** Daily: the three things that matter most today. */
export function DailyHeader({ anchor }: { anchor: Date }) {
  const key = toKey(anchor);
  const priorities = usePlanner((s) => s.days[key]?.priorities) ?? [];
  const updateDay = usePlanner((s) => s.updateDay);
  const set = (i: number, v: string) => {
    const next = [0, 1, 2].map((j) => (j === i ? v : priorities[j] ?? ''));
    updateDay(key, { priorities: next });
  };
  return (
    <section className="rounded-[28px] bg-white p-4">
      <h3 className="mb-2 flex items-center gap-2 text-[15px] font-semibold text-cocoa">
        <span className="text-sun-ink">★</span>
        أهم ثلاثة أشياء اليوم
      </h3>
      <ol className="space-y-1.5">
        {[0, 1, 2].map((i) => (
          <PriorityInput key={`${key}-${i}`} index={i} value={priorities[i] ?? ''} onSave={(v) => set(i, v)} dep={key} />
        ))}
      </ol>
    </section>
  );
}

function PriorityInput({ index, value, onSave, dep }: { index: number; value: string; onSave: (v: string) => void; dep: string }) {
  const [draft, setDraft] = useDraft(value, onSave, dep);
  return (
    <li className="flex items-center gap-3">
      <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold', draft ? 'bg-brand text-white' : 'bg-brand-tint text-brand')}>{fmt(index + 1)}</span>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={90}
        placeholder={['الأهم على الإطلاق', 'ثم هذا', 'وإن بقي وقت'][index]}
        aria-label={`الأولوية ${index + 1}`}
        className="h-10 min-w-0 flex-1 border-b border-sand-soft bg-transparent text-[15px] outline-none placeholder:text-ink-faint focus:border-brand-soft"
      />
    </li>
  );
}

/** Weekly: a focus for the week and a reward that unlocks at the target. */
export function WeeklyHeader({ anchor }: { anchor: Date }) {
  const key = weekKey(anchor);
  const plan = usePlanner((s) => s.weeks[key]) ?? {};
  const todos = usePlanner((s) => s.todos);
  const updateWeek = usePlanner((s) => s.updateWeek);
  const toast = useToast();
  const prog = weekProgress(todos, anchor);
  const target = plan.target ?? DEFAULT_TARGET;
  const unlocked = prog.total > 0 && prog.pct >= target;
  const [rewardDraft, setRewardDraft] = useDraft(plan.reward ?? '', (v) => updateWeek(key, { reward: v }), key);

  return (
    <div className="space-y-3">
      <FocusLine label="تركيز الأسبوع" placeholder="مثلًا: أنهي مشروع العميل" value={plan.focus ?? ''} onSave={(v) => updateWeek(key, { focus: v })} dep={key} />

      <section className={cx('relative overflow-hidden rounded-[30px] p-5', unlocked ? 'bg-sun-soft' : 'bg-gradient-to-bl from-brand-tint to-white')}>
        <div className="flex items-start gap-4">
          <motion.div animate={unlocked ? { rotate: [0, -6, 6, 0] } : {}} transition={{ duration: 0.8, repeat: unlocked && !plan.claimedAt ? Infinity : 0, repeatDelay: 1.4 }}>
            <GiftArt open={unlocked} className="w-24 shrink-0" />
          </motion.div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-brand-deep">
              <Gift size={14} />
              مكافأة نهاية الأسبوع
            </p>
            <input
              value={rewardDraft}
              onChange={(e) => setRewardDraft(e.target.value)}
              maxLength={60}
              placeholder="بماذا ستكافئ نفسك؟"
              aria-label="المكافأة"
              className="mt-1 h-9 w-full border-b border-brand-soft/60 bg-transparent text-[17px] font-semibold text-cocoa outline-none placeholder:font-normal placeholder:text-ink-faint focus:border-brand"
            />
            {!rewardDraft && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {REWARD_IDEAS.slice(0, 4).map((r) => (
                  <button key={r} type="button" onClick={() => setRewardDraft(r)} className="rounded-full bg-white/80 px-2.5 py-1 text-[12px] text-ink-muted hover:text-brand">
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-ink-muted">
            <span>
              أنجزت {fmt(prog.done)} من {fmt(prog.total)} مهام الأسبوع
            </span>
            <span className="tabular-nums">
              {fmt(prog.pct)}٪ / {fmt(target)}٪
            </span>
          </div>
          <div className="relative h-3 overflow-hidden rounded-full bg-white">
            <motion.div className={cx('h-full rounded-full', unlocked ? 'bg-sun' : 'bg-brand')} initial={false} animate={{ width: `${Math.min(100, prog.pct)}%` }} transition={{ type: 'spring', stiffness: 140, damping: 22 }} />
            <span className="absolute top-0 h-full w-0.5 bg-cocoa/30" style={{ insetInlineStart: `${target}%` }} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[12px] text-ink-faint">
              تُفتح عند
              {[60, 80, 100].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateWeek(key, { target: t })}
                  aria-pressed={target === t}
                  className={cx('rounded-full px-2 py-0.5 tabular-nums', target === t ? 'bg-brand text-white' : 'bg-white/70 text-ink-muted')}
                >
                  {fmt(t)}٪
                </button>
              ))}
            </div>
          </div>
          <AnimatePresence>
            {unlocked && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4">
                {plan.claimedAt ? (
                  <p className="rounded-2xl bg-white/80 px-4 py-3 text-center text-[14px] font-medium text-cocoa">استمتع بمكافأتك، فقد استحققتها بجدارة!</p>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      updateWeek(key, { claimedAt: Date.now() });
                      haptic('success');
                      burst(e.currentTarget, true);
                      toast({ message: `مبروك! ${plan.reward ? `«${plan.reward}»` : 'مكافأتك'} بانتظارك.`, tone: 'cheer' });
                    }}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-white shadow-[0_12px_26px_-14px_rgba(137,66,254,0.9)]"
                  >
                    <Gift size={18} />
                    افتح مكافأتك
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

/** Monthly: an intention for the month. */
export function MonthlyHeader({ anchor }: { anchor: Date }) {
  const key = monthKey(anchor);
  const plan = usePlanner((s) => s.months[key]) ?? {};
  const updateMonth = usePlanner((s) => s.updateMonth);
  return (
    <div className="space-y-3">
      <FocusLine label="نية الشهر" placeholder="مثلًا: أعتني بصحتي أكثر" value={plan.focus ?? ''} onSave={(v) => updateMonth(key, { focus: v })} dep={key} />
      <MonthTracker month={anchor} />
    </div>
  );
}
