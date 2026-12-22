import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Download, MoreHorizontal, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { STEPS } from '../lib/content';
import type { Route, StepId } from '../lib/types';
import { completion, stepScores, usePlanner } from '../store/planner';
import { cx, fmt } from '../lib/utils';
import { YearRuler } from './YearRuler';
import { LogoMark } from './Logo';
import { ConfirmDialog, useToast } from './Overlay';
import { exportBackup, readBackup, clearImages } from '../lib/backup';

function useClickOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [open, close]);
  return ref;
}

function SaveIndicator() {
  const updatedAt = usePlanner((s) => s.updatedAt);
  const [pulse, setPulse] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 1200);
    return () => clearTimeout(t);
  }, [updatedAt]);
  return (
    <span className="hidden items-center gap-1.5 text-[12px] text-ink-faint sm:inline-flex" aria-live="polite">
      <Check size={14} className={cx('transition-colors', pulse ? 'text-cocoa' : 'text-mocha-soft')} />
      {pulse ? 'تم الحفظ' : 'يُحفظ تلقائيًا'}
    </span>
  );
}

export function TopBar({ step, go }: { step: StepId; go: (s: Route) => void }) {
  const data = usePlanner();
  const pct = completion(data);
  const scores = stepScores(data);
  const idx = STEPS.findIndex((s) => s.id === step);
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const menuRef = useClickOutside(menu, () => setMenu(false));
  const moreRef = useClickOutside(more, () => setMore(false));
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  return (
    <header className="sticky top-0 z-40 border-b border-sand/70 bg-cream/85 pt-[env(safe-area-inset-top)] backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-8">
        <button type="button" onClick={() => go('journey')} className="flex items-center gap-2 rounded-xl" aria-label="بدء، العودة إلى رحلتي">
          <LogoMark className="h-8 w-8" />
          <span className="font-display text-[20px] font-medium tracking-tight text-cocoa">2027</span>
        </button>
        <span className="h-5 w-px bg-sand-deep" aria-hidden />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-expanded={menu}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-full py-1.5 pe-2 ps-3 text-[14px] text-ink hover:bg-sand-soft"
          >
            <span className="font-medium">{STEPS[idx]?.label}</span>
            <span className="text-ink-faint">{fmt(idx + 1)} من {fmt(STEPS.length)}</span>
            <ChevronDown size={16} className={cx('text-ink-faint transition-transform', menu && 'rotate-180')} />
          </button>
          <AnimatePresence>
            {menu && (
              <motion.nav
                role="menu"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-12 w-72 rounded-card border border-sand bg-white p-2 shadow-lift"
              >
                {STEPS.map((s, i) => {
                  const done = s.id !== 'summary' && scores[s.id] >= 1;
                  const partial = !done && scores[s.id] > 0;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        go(s.id);
                        setMenu(false);
                      }}
                      className={cx(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[14px] transition-colors hover:bg-sand-soft',
                        s.id === step && 'bg-sand-soft font-medium text-cocoa',
                      )}
                    >
                      <span
                        className={cx(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px]',
                          done ? 'border-brand bg-brand text-white' : partial ? 'border-mocha text-mocha-ink' : 'border-sand-deep text-ink-faint',
                        )}
                      >
                        {done ? <Check size={12} /> : fmt(i + 1)}
                      </span>
                      <span className="flex-1">{s.label}</span>
                      {partial && <span className="text-[11px] text-ink-faint">بدأت</span>}
                    </button>
                  );
                })}
              </motion.nav>
            )}
          </AnimatePresence>
        </div>

        <div className="ms-auto flex items-center gap-2 md:gap-3">
          <SaveIndicator />
          <span className="text-[13px] tabular-nums text-ink-muted" title="نسبة اكتمال الخطة">
            {fmt(pct)}٪
          </span>
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMore((v) => !v)}
              aria-label="خيارات الخطة"
              aria-expanded={more}
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-sand-soft hover:text-cocoa"
            >
              <MoreHorizontal size={18} />
            </button>
            <AnimatePresence>
              {more && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-12 w-64 rounded-card border border-sand bg-white p-2 shadow-lift"
                >
                  <MenuItem icon={<Download size={16} />} onClick={async () => { setMore(false); try { await exportBackup(data); toast({ message: 'تم حفظ نسخة احتياطية من خطتك' }); } catch (e) { if ((e as { code?: string })?.code !== 'declined' && (e as { message?: string })?.message !== 'Share canceled') toast({ message: 'تعذّر حفظ النسخة الاحتياطية.' }); } }}>
                    حفظ نسخة احتياطية
                  </MenuItem>
                  <MenuItem icon={<Upload size={16} />} onClick={() => fileRef.current?.click()}>
                    استعادة من نسخة احتياطية
                  </MenuItem>
                  <div className="my-1 h-px bg-sand" />
                  <MenuItem icon={<RotateCcw size={16} />} danger onClick={() => { setConfirmReset(true); setMore(false); }}>
                    البدء من جديد
                  </MenuItem>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button
            type="button"
            onClick={() => go('today')}
            aria-label="إغلاق الرحلة والعودة إلى التطبيق"
            title="العودة إلى التطبيق"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-muted shadow-[0_2px_8px_-4px_rgba(33,37,41,0.3)] hover:text-cocoa"
          >
            <X size={18} />
          </button>
        </div>
      </div>
      <YearRuler value={pct} className="mx-auto max-w-6xl px-4 md:px-8" />
      <div className="h-2" />

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          setMore(false);
          if (!f) return;
          try {
            data.importData(await readBackup(f));
            toast({ message: 'تمت استعادة خطتك' });
          } catch {
            toast({ message: 'هذا الملف ليس نسخة احتياطية من التطبيق. اختر ملف ‎.json‎ حفظته منه.' });
          }
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="البدء من جديد؟"
        body="سيُحذف كل ما كتبته على هذا الجهاز: الإجابات والأهداف والصور والعادات والمهام والرسالة. احفظ نسخة احتياطية أولًا إن أردت الاحتفاظ بها."
        confirmLabel="حذف كل شيء"
        onConfirm={async () => {
          data.reset();
          await clearImages();
          localStorage.removeItem('planner-2027:onboarded');
          go('welcome');
        }}
      />
    </header>
  );
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[14px] transition-colors hover:bg-sand-soft',
        danger ? 'text-[#C2334D]' : 'text-ink',
      )}
    >
      <span className="text-ink-faint">{icon}</span>
      {children}
    </button>
  );
}
