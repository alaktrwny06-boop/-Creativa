import { AnimatePresence, motion } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { cx } from '../lib/utils';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, IconButton, useOnEscape } from './ui';

function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

function useRestoreFocus(open: boolean, container: React.RefObject<HTMLElement>) {
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const el = container.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, button');
      el?.focus();
    }, 60);
    return () => {
      clearTimeout(t);
      prev?.focus?.();
    };
  }, [open, container]);
}

/** Side panel on desktop, bottom sheet on mobile. */
export function Sheet({ open, onClose, title, subtitle, icon, children, footer }: { open: boolean; onClose: () => void; title: string; subtitle?: string; icon?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollLock(open);
  useOnEscape(open, onClose);
  useRestoreFocus(open, ref);
  const [isDesktop, setDesktop] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const h = () => setDesktop(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={ref}
            className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-panel bg-cream shadow-sheet md:inset-y-3 md:left-3 md:right-auto md:max-h-none md:w-[520px] md:rounded-panel"
            initial={isDesktop ? { x: -40, opacity: 0 } : { y: '100%' }}
            animate={isDesktop ? { x: 0, opacity: 1 } : { y: 0 }}
            exit={isDesktop ? { x: -40, opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-sand-deep md:hidden" />
            <header className="flex items-start gap-4 px-6 pb-4 pt-5 md:px-8 md:pt-8">
              {icon && <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand">{icon}</div>}
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-medium text-cocoa">{title}</h2>
                {subtitle && <p className="mt-1 text-[14px] text-ink-muted">{subtitle}</p>}
              </div>
              <IconButton label="إغلاق" onClick={onClose}>
                <X size={18} />
              </IconButton>
            </header>
            <div className="flex-1 overflow-y-auto px-6 pb-6 md:px-8">{children}</div>
            {footer && <footer className="border-t border-sand px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onClose }: { open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollLock(open);
  useOnEscape(open, onClose);
  useRestoreFocus(open, ref);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-5" role="alertdialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={ref}
            className="relative w-full max-w-sm rounded-panel bg-cream p-7 shadow-sheet"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
          >
            <h2 className="font-display text-lg text-cocoa">{title}</h2>
            <p className="mt-2 text-[14px] leading-7 text-ink-muted">{body}</p>
            <div className="mt-6 flex gap-3">
              <Button variant="danger" className="flex-1" onClick={() => { onConfirm(); onClose(); }}>
                {confirmLabel}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={onClose} data-autofocus>
                إلغاء
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Toasts ---------- */

interface Toast {
  id: number;
  message: string;
  /** a celebratory card for positive phrases */
  tone?: 'cheer' | 'gentle';
  action?: { label: string; run: () => void };
}
const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((s) => [...s.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), t.tone ? 3200 : 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((t) =>
            t.tone ? (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                className={cx(
                  'pointer-events-auto flex max-w-sm items-center gap-3 rounded-[22px] py-3 pe-5 ps-3 text-[14px] font-medium shadow-[0_18px_40px_-18px_rgba(137,66,254,0.6)]',
                  t.tone === 'cheer' ? 'bg-brand text-white' : 'border border-sand bg-white text-cocoa',
                )}
              >
                <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', t.tone === 'cheer' ? 'bg-sun text-cocoa' : 'bg-brand-tint text-brand')}>
                  {t.tone === 'cheer' ? <Check size={18} strokeWidth={3} /> : <Sparkles size={17} />}
                </span>
                <span className="leading-6">{t.message}</span>
              </motion.div>
            ) : (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto flex items-center gap-4 rounded-full bg-ink py-2.5 pe-2.5 ps-5 text-[14px] text-cream shadow-lift"
            >
              <span>{t.message}</span>
              {t.action && (
                <button
                  type="button"
                  className="rounded-full bg-cream/10 px-3.5 py-1.5 text-[13px] font-medium text-cream hover:bg-cream/20"
                  onClick={() => {
                    t.action!.run();
                    setToasts((s) => s.filter((x) => x.id !== t.id));
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
            ),
          )}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
