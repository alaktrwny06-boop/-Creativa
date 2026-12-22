import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { STEPS } from '../lib/content';
import type { StepId } from '../lib/types';
import { Illustration } from './Illustrations';

export function StepHeader({ step, children, title, art = true }: { step: StepId; children?: ReactNode; title?: string; art?: boolean }) {
  const meta = STEPS.find((s) => s.id === step)!;
  const reduce = useReducedMotion();
  return (
    <header className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-center md:justify-between md:gap-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-[28px] font-medium leading-[1.4] text-cocoa md:text-[40px]">{title ?? meta.title}</h1>
        {meta.description && <p className="mt-4 text-[15px] leading-8 text-ink-muted md:text-[17px]">{meta.description}</p>}
        {children}
      </div>
      {art && <motion.div
        className="-order-1 w-32 shrink-0 md:order-none md:w-56"
        initial={reduce ? false : { opacity: 0, scale: 0.88, rotate: -4 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.1 }}
      >
        <Illustration name={step} className="h-auto w-full" />
      </motion.div>}
    </header>
  );
}
