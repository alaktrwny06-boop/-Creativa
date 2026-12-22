import { Check, X } from 'lucide-react';
import type { Habit } from '../lib/types';
import { burst } from '../lib/celebrate';
import { haptic } from '../lib/native';
import { HABIT_DONE, HABIT_MISSED, pick } from '../lib/phrases';
import { usePlanner } from '../store/planner';
import { cx, toKey } from '../lib/utils';
import { useToast } from './Overlay';

/** ✓ / ✗ for one habit on one day. Tapping the selected state again clears it. */
export function HabitToggle({ habit, date = new Date(), size = 'md', labels = false }: { habit: Habit; date?: Date; size?: 'md' | 'lg'; labels?: boolean }) {
  const setDay = usePlanner((s) => s.setHabitDay);
  const toast = useToast();
  const key = toKey(date);
  const state = habit.log[key];

  const mark = (value: boolean, el: HTMLElement) => {
    if (state === value) {
      setDay(habit.id, key, null);
      haptic('light');
      return;
    }
    setDay(habit.id, key, value);
    if (value) {
      haptic('success');
      burst(el);
      toast({ message: pick(HABIT_DONE), tone: 'cheer' });
    } else {
      haptic('warning');
      toast({ message: pick(HABIT_MISSED), tone: 'gentle' });
    }
  };

  const base = cx(
    'flex items-center justify-center gap-2 rounded-full font-medium transition-all active:scale-95',
    size === 'lg' ? 'h-12 flex-1 text-[14px]' : 'h-10 w-10',
  );
  return (
    <div className={cx('flex gap-2', size === 'lg' && 'w-full')} role="group" aria-label={`حالة «${habit.name}»`}>
      <button
        type="button"
        aria-pressed={state === true}
        aria-label={labels ? undefined : 'أنجزتها'}
        onClick={(e) => mark(true, e.currentTarget)}
        className={cx(base, state === true ? 'bg-brand text-white shadow-[0_8px_18px_-10px_rgba(137,66,254,0.8)]' : 'border border-sand-deep bg-white text-ink-muted hover:border-brand hover:text-brand')}
      >
        <Check size={size === 'lg' ? 18 : 19} strokeWidth={2.6} />
        {labels && 'أنجزتها'}
      </button>
      <button
        type="button"
        aria-pressed={state === false}
        aria-label={labels ? undefined : 'لم أنجزها'}
        onClick={(e) => mark(false, e.currentTarget)}
        className={cx(base, state === false ? 'bg-[#C2334D] text-white' : 'border border-sand-deep bg-white text-ink-muted hover:border-[#C2334D] hover:text-[#C2334D]')}
      >
        <X size={size === 'lg' ? 18 : 19} strokeWidth={2.6} />
        {labels && 'لم أنجزها'}
      </button>
    </div>
  );
}
