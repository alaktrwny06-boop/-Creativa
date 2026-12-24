import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { lastVisitedStep } from '../lib/nav';
import type { Route } from '../lib/types';
import { completion, usePlanner } from '../store/planner';
import { Button } from '../components/ui';
import { YearRuler } from '../components/YearRuler';
import { Logo } from '../components/Logo';
import { fmt } from '../lib/utils';

const DIGITS = ['2', '0', '2', '7'];

export function Welcome({ go }: { go: (s: Route) => void }) {
  const data = usePlanner();
  const reduce = useReducedMotion();
  const pct = completion(data);
  const returning = pct > 0;
  const resume = lastVisitedStep() ?? 'intro';

  const fade = (delay: number) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.7, ease: [0.2, 0.7, 0.2, 1] } };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8 md:px-10 md:py-10">
        <motion.div {...fade(0.1)} className="flex items-center justify-between gap-4">
          <Logo className="w-[132px] md:w-[168px]" />
          <p className="text-[13px] text-ink-muted">سنة أحقق فيها أحلامي</p>
        </motion.div>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[27rem_minmax(0,1fr)] lg:gap-12">
          {/* Copy */}
          <div className="order-2 max-w-xl lg:order-1">
            <motion.h1 {...fade(0.9)} className="font-display text-[34px] font-medium leading-[1.35] text-cocoa md:text-[48px]">
              مرحبًا بك في 2027
            </motion.h1>
            <motion.p {...fade(1.05)} className="mt-5 text-[17px] leading-9 text-ink-muted md:text-[19px]">
              عام جديد، فرصة جديدة، ونسخة جديدة منك. هنا تبدأ رحلتك لصناعة عام يشبه أحلامك.
            </motion.p>

            <motion.div {...fade(1.2)} className="mt-10 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => go(returning ? resume : 'intro')}>
                {returning ? 'أكمل رحلتي' : 'ابدأ رحلتي'}
                <ArrowLeft size={18} />
              </Button>
              {returning && (
                <Button size="lg" variant="ghost" onClick={() => go('today')}>
                  الصفحة الرئيسية
                </Button>
              )}
            </motion.div>
            {returning && (
              <motion.p {...fade(1.3)} className="mt-4 text-[13px] text-ink-faint">
                {data.name ? `أهلًا من جديد يا ${data.name}، ` : 'أهلًا من جديد، '}
                خطتك مكتملة بنسبة {fmt(pct)}٪
              </motion.p>
            )}
          </div>

          {/* The year */}
          <div className="relative order-1 lg:order-2" aria-hidden>
            <div dir="ltr" className="flex select-none justify-center font-display font-semibold leading-[0.85] tracking-[-0.05em] text-brand lg:justify-end">
              {DIGITS.map((d, i) => (
                <motion.span
                  key={i}
                  className="text-[34vw] lg:text-[clamp(11rem,18vw,18rem)]"
                  initial={reduce ? false : { opacity: 0, y: 40, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ delay: 0.15 + i * 0.14, duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
                >
                  {d}
                </motion.span>
              ))}
            </div>
            <motion.div
              className="mx-auto mt-6 w-full max-w-[40rem] lg:me-0"
              initial={reduce ? false : { opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              style={{ transformOrigin: 'right' }}
              transition={{ delay: 0.8, duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <YearRuler value={returning ? pct : 0} showLabels />
            </motion.div>
          </div>
        </div>

        <motion.blockquote {...fade(1.45)} className="max-w-2xl border-r-[3px] border-sun pr-5 text-[15px] leading-8 text-cocoa md:text-[17px]">
          هذه السنة ليست مجرد أيام تمر، بل أهداف سأحققها وخطوات سأفتخر بها.
        </motion.blockquote>
      </div>
    </div>
  );
}
