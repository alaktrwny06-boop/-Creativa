import { motion } from 'framer-motion';
import { CalendarDays, House, NotebookPen, Repeat, HeartPulse, UserRound, Wallet } from 'lucide-react';
import type { Route } from '../lib/types';
import { haptic } from '../lib/native';
import { cx } from '../lib/utils';

const TABS: { id: Route; label: string; icon: typeof House }[] = [
  { id: 'today', label: 'يومي', icon: House },
  { id: 'calendar', label: 'التقويم', icon: CalendarDays },
  { id: 'tasks', label: 'التخطيط', icon: NotebookPen },
  { id: 'tracker', label: 'العادات', icon: Repeat },
  { id: 'finance', label: 'المالية', icon: Wallet },
  { id: 'health', label: 'صحتي', icon: HeartPulse },
  { id: 'journey', label: 'حسابي', icon: UserRound },
];

export function TabBar({ route, go }: { route: Route; go: (r: Route) => void }) {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[28px] border border-white bg-white/90 px-0.5 shadow-[0_16px_44px_-18px_rgba(137,66,254,0.5)] backdrop-blur-xl print:hidden"
    >
      <ul className="flex h-[68px] items-stretch">
        {TABS.map(({ id, label, icon: I }) => {
          const active = route === id || (id === 'journey' && route === 'summary');
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  if (!active) haptic('light');
                  go(id);
                }}
                className="flex h-full w-full flex-col items-center justify-center gap-1"
              >
                <span className="relative flex h-8 w-11 items-center justify-center">
                  {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-brand-tint" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                  <I size={20} strokeWidth={active ? 2.2 : 1.7} className={cx('relative transition-colors', active ? 'text-brand' : 'text-ink-faint')} />
                </span>
                <span className={cx('whitespace-nowrap text-[10.5px] transition-colors', active ? 'font-semibold text-brand' : 'text-ink-faint')}>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
