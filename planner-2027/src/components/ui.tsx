import { forwardRef, useEffect, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, type InputHTMLAttributes } from 'react';
import { cx } from '../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(
  function Button({ variant = 'primary', size = 'md', className, type = 'button', ...p }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        className={cx(
          'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background,color,border,transform,box-shadow] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 select-none',
          size === 'sm' && 'h-9 px-4 text-[13px]',
          size === 'md' && 'h-11 px-6 text-[15px]',
          size === 'lg' && 'h-14 px-9 text-base',
          variant === 'primary' && 'bg-brand text-white hover:bg-brand-deep shadow-[0_10px_24px_-12px_rgba(137,66,254,0.7)]',
          variant === 'secondary' && 'border border-sand-deep bg-white text-cocoa hover:border-brand-soft hover:bg-brand-tint hover:text-brand-deep',
          variant === 'ghost' && 'text-ink-muted hover:bg-brand-tint hover:text-brand-deep',
          variant === 'danger' && 'bg-[#C2334D] text-white hover:bg-[#A3283F]',
          className,
        )}
        {...p}
      />
    );
  },
);

export function IconButton({ label, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-sand-soft hover:text-cocoa',
        className,
      )}
      {...p}
    >
      {children}
    </button>
  );
}

/** Textarea that grows with its content. */
export const AutoTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { minRows?: number }>(
  function AutoTextarea({ className, minRows = 3, value, ...p }, outerRef) {
    const inner = useRef<HTMLTextAreaElement | null>(null);
    useLayoutEffect(() => {
      const el = inner.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }, [value]);
    return (
      <textarea
        ref={(el) => {
          inner.current = el;
          if (typeof outerRef === 'function') outerRef(el);
          else if (outerRef) outerRef.current = el;
        }}
        rows={minRows}
        value={value}
        className={cx('field resize-none overflow-hidden', className)}
        {...p}
      />
    );
  },
);

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function TextInput(
  { className, ...p },
  ref,
) {
  return <input ref={ref} className={cx('field h-12', className)} {...p} />;
});

export function Field({ label, hint, error, children, htmlFor, optional }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string; optional?: boolean }) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="flex items-baseline gap-2 text-[14px] font-medium text-ink">
        {label}
        {optional && <span className="text-[12px] font-normal text-ink-faint">اختياري</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[13px] text-[#C2334D]">{error}</p>
      ) : hint ? (
        <p className="text-[13px] text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, name }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex w-full rounded-full border border-sand bg-sand-soft p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            'h-9 flex-1 rounded-full px-3 text-[13px] transition-all',
            value === o.id ? 'bg-white font-medium text-brand-deep shadow-[0_1px_3px_rgba(33,37,41,0.15)]' : 'text-ink-muted hover:text-cocoa',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ art, title, body, action }: { art: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-panel border border-dashed border-sand-deep bg-white/50 px-6 py-14 text-center">
      <div className="mb-5 text-mocha">{art}</div>
      <h3 className="font-display text-lg font-medium text-cocoa">{title}</h3>
      <p className="mt-2 max-w-sm text-[14px] leading-7 text-ink-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function useOnEscape(active: boolean, fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && ref.current();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active]);
}

export function ProgressRing({ value, size = 44, stroke = 3, track = '#E6E8EC', color = '#8942FE' }: { value: number; size?: number; stroke?: number; track?: string; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, value / 100))}
        style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(.2,.7,.2,1)' }}
      />
    </svg>
  );
}
