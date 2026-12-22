import { Check, ChevronLeft, Download, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Route } from '../lib/types';
import { STEPS } from '../lib/content';
import { completion, stepScores, usePlanner } from '../store/planner';
import { exportBackup, readBackup, clearImages } from '../lib/backup';
import { cx, fmt } from '../lib/utils';
import { Illustration } from '../components/Illustrations';
import { Logo } from '../components/Logo';
import { ConfirmDialog, useToast } from '../components/Overlay';
import { ProgressRing } from '../components/ui';
import { YearRuler } from '../components/YearRuler';
import { AppHeader, SectionTitle } from './AppHeader';

export function Journey({ go }: { go: (r: Route) => void }) {
  const data = usePlanner();
  const pct = completion(data);
  const scores = stepScores(data);
  const stations = STEPS.filter((s) => s.id !== 'summary');

  return (
    <div className="app-page">
      <AppHeader title="رحلتي" subtitle="خطتك لعام 2027 في ثماني محطات، ويمكنك العودة إلى أي محطة متى شئت." />

      <section className="rounded-[28px] border border-sand bg-white p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-[14px] text-ink-muted">اكتمال الخطة</p>
          <p className="text-[26px] font-semibold tabular-nums text-brand">{fmt(pct)}٪</p>
        </div>
        <YearRuler value={pct} className="mt-3" />
      </section>

      <SectionTitle>المحطات</SectionTitle>
      <ol className="space-y-2">
        {stations.map((s, i) => {
          const v = scores[s.id];
          const done = v >= 1;
          return (
            <li key={s.id}>
              <button type="button" onClick={() => go(s.id)} className="flex w-full items-center gap-3 rounded-[22px] border border-sand bg-white p-3 text-start transition-colors hover:border-brand-soft">
                <Illustration name={s.id} className="w-14 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] text-ink-faint">المحطة {fmt(i + 1)}</span>
                  <span className="block truncate text-[15px] font-semibold text-cocoa">{s.label}</span>
                </span>
                {done ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white">
                    <Check size={16} strokeWidth={3} />
                  </span>
                ) : (
                  <span className="relative">
                    <ProgressRing value={v * 100} size={32} stroke={3} />
                  </span>
                )}
                <ChevronLeft size={18} className="text-ink-faint" />
              </button>
            </li>
          );
        })}
      </ol>

      <button type="button" onClick={() => go('summary')} className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-medium text-white shadow-[0_12px_26px_-14px_rgba(137,66,254,0.9)]">
        عرض خطتي كاملة
      </button>

      <SectionTitle>بياناتي</SectionTitle>
      <DataActions onReset={() => go('welcome')} />

      <footer className="mt-10 flex flex-col items-center gap-3 pb-4 text-center">
        <Logo className="w-24 opacity-90" />
        <p className="text-[12px] text-ink-faint">2027 | سنة أحقق فيها أحلامي · الإصدار 1.0</p>
      </footer>
    </div>
  );
}

function DataActions({ onReset }: { onReset: () => void }) {
  const data = usePlanner();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="overflow-hidden rounded-[24px] border border-sand bg-white">
      <p className="flex items-start gap-3 border-b border-sand bg-brand-tint/60 px-4 py-3 text-[13px] leading-6 text-ink-muted">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-brand" />
        بياناتك محفوظة على جهازك فقط، ولا تُرسَل إلى أي مكان. احفظ نسخة احتياطية بين حين وآخر.
      </p>
      <Row
        icon={<Download size={18} />}
        onClick={async () => {
          try {
            await exportBackup(data);
            toast({ message: 'تم حفظ نسخة احتياطية من خطتك' });
          } catch (e) {
            if ((e as { code?: string })?.code !== 'declined' && (e as { message?: string })?.message !== 'Share canceled') toast({ message: 'تعذّر حفظ النسخة الاحتياطية.' });
          }
        }}
      >
        حفظ نسخة احتياطية
      </Row>
      <Row icon={<Upload size={18} />} onClick={() => fileRef.current?.click()}>
        استعادة من نسخة احتياطية
      </Row>
      <Row icon={<RotateCcw size={18} />} danger onClick={() => setConfirm(true)}>
        البدء من جديد
      </Row>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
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
        open={confirm}
        onClose={() => setConfirm(false)}
        title="البدء من جديد؟"
        body="سيُحذف كل ما كتبته على هذا الجهاز: الإجابات والأهداف والصور والعادات والمهام والرسالة. احفظ نسخة احتياطية أولًا إن أردت الاحتفاظ بها."
        confirmLabel="حذف كل شيء"
        onConfirm={async () => {
          data.reset();
          await clearImages();
          localStorage.removeItem('planner-2027:onboarded');
          onReset();
        }}
      />
    </div>
  );
}

function Row({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cx('flex w-full items-center gap-3 border-b border-sand px-4 py-3.5 text-start text-[15px] last:border-0 hover:bg-sand-soft/60', danger ? 'text-[#C2334D]' : 'text-ink')}>
      <span className={danger ? '' : 'text-brand'}>{icon}</span>
      <span className="flex-1">{children}</span>
      <ChevronLeft size={17} className="text-ink-faint" />
    </button>
  );
}
