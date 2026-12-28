import { motion } from 'framer-motion';
import { CalendarDays, House, NotebookPen, Repeat, HeartPulse, UserRound, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Route } from '../lib/types';
import { Logo } from '../components/Logo';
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

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const h = () => setM(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [q]);
  return m;
}

export function TabBar({ route, go }: { route: Route; go: (r: Route) => void }) {
  const desktop = useMedia('(min-width: 1024px)');
  const pick = (id: Route, active: boolean) => {
    if (!active) haptic('light');
    go(id);
  };
  const isActive = (id: Route) => route === id || (id === 'journey' && route === 'summary');

  if (desktop) {
    return (
      <nav aria-label="التنقل الرئيسي" className="fixed bottom-4 right-4 top-4 z-40 flex w-60 flex-col rounded-[32px] border border-white bg-white/90 p-4 shadow-[0_16px_44px_-22px_rgba(137,66,254,0.55)] backdrop-blur-xl print:hidden">
        <Logo className="mx-3 mb-8 mt-3 w-28" />
        <ul className="flex flex-1 flex-col gap-1">
          {TABS.map(({ id, label, icon: I }) => {
            const active = isActive(id);
            return (
              <li key={id}>
                <button type="button" aria-current={active ? 'page' : undefined} onClick={() => pick(id, active)} className={cx('relative flex h-12 w-full items-center gap-3 rounded-2xl px-4 text-[15px] transition-colors', active ? 'font-semibold text-brand' : 'text-ink-muted hover:bg-sand-soft/70 hover:text-cocoa')}>
                  {active && <motion.span layoutId="side-pill" className="absolute inset-0 rounded-2xl bg-brand-tint" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <I size={20} strokeWidth={active ? 2.2 : 1.8} className="relative" />
                  <span className="relative">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="px-3 text-[12px] leading-5 text-ink-faint">بياناتك محفوظة على جهازك فقط.</p>
      </nav>
    );
  }

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[28px] border border-white bg-white/90 px-0.5 shadow-[0_16px_44px_-18px_rgba(137,66,254,0.5)] backdrop-blur-xl md:bottom-5 md:max-w-2xl md:rounded-[32px] md:px-2 print:hidden"
    >
      <ul className="flex h-[68px] items-stretch md:h-[80px]">
        {TABS.map(({ id, label, icon: I }) => {
          const active = isActive(id);
          return (
            <li key={id} className="flex-1">
              <button type="button" aria-current={active ? 'page' : undefined} onClick={() => pick(id, active)} className="flex h-full w-full flex-col items-center justify-center gap-1 md:gap-1.5">
                <span className="relative flex h-8 w-11 items-center justify-center md:h-9 md:w-14">
                  {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-brand-tint" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                  <I size={20} strokeWidth={active ? 2.2 : 1.7} className={cx('relative transition-colors md:h-6 md:w-6', active ? 'text-brand' : 'text-ink-faint')} />
                </span>
                <span className={cx('whitespace-nowrap text-[10.5px] transition-colors md:text-[13px]', active ? 'font-semibold text-brand' : 'text-ink-faint')}>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
