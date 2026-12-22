import type { ReactNode } from 'react';

/** iOS-style large title for the app tabs. */
export function AppHeader({ title, subtitle, action, eyebrow }: { title: string; subtitle?: string; action?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4 pt-4 md:pt-8">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[13px] text-ink-faint">{eyebrow}</div>}
        <h1 className="font-display text-[30px] font-semibold leading-tight text-cocoa md:text-[36px]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[14px] leading-7 text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between gap-3">
      <h2 className="text-[17px] font-semibold text-cocoa">{children}</h2>
      {action}
    </div>
  );
}

export function LinkButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full px-2 py-1 text-[13px] font-medium text-brand hover:bg-brand-tint">
      {children}
    </button>
  );
}
