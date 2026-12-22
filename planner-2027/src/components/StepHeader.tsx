import type { ReactNode } from 'react';
import { STEPS } from '../lib/content';
import type { StepId } from '../lib/types';

export function StepHeader({ step, children, title }: { step: StepId; children?: ReactNode; title?: string }) {
  const meta = STEPS.find((s) => s.id === step)!;
  return (
    <header className="mb-10 max-w-2xl md:mb-14">
      <h1 className="font-display text-[28px] font-medium leading-[1.4] text-cocoa md:text-[40px]">{title ?? meta.title}</h1>
      {meta.description && <p className="mt-4 text-[15px] leading-8 text-ink-muted md:text-[17px]">{meta.description}</p>}
      {children}
    </header>
  );
}
