import { Check, Download, Pencil, Printer } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CATEGORIES, CLOSING_LINE, MONTHS, QUARTERS, VISION_QUESTIONS } from '../lib/content';
import type { StepId } from '../lib/types';
import { useStepNav } from '../lib/nav';
import { canPrint, isFramed } from '../lib/download';
import { habitStats } from '../lib/habits';
import { completion, usePlanner } from '../store/planner';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Overlay';
import { Button } from '../components/ui';
import { YearRuler } from '../components/YearRuler';
import { Logo } from '../components/Logo';
import { Illustration } from '../components/Illustrations';
import { burst, firstTime } from '../lib/celebrate';
import { TileContent, sizeClass } from '../components/BoardTile';
import { PriorityTag } from './Goals';
import { daysLabel } from './Habits';
import { countLabel, cx, fmt } from '../lib/utils';

export function Summary() {
  const d = usePlanner();
  const { go } = useStepNav();
  const toast = useToast();
  const docRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  useEffect(() => {
    if (!firstTime('summary-visit')) return;
    const t = setTimeout(() => burst(null, true), 500);
    return () => clearTimeout(t);
  }, []);
  const pct = completion(d);
  const visionAnswers = VISION_QUESTIONS.filter((q) => (d.vision[q.id] ?? '').trim());
  const cats = CATEGORIES.filter((c) => d.goals.some((g) => g.categoryId === c.id));
  const allTasks = d.goals.flatMap((g) => g.tasks);

  const downloadPdf = async () => {
    if (!docRef.current) return;
    setExporting(true);
    try {
      const { exportPdf } = await import('../lib/pdf');
      await exportPdf(docRef.current, 'my-2027-plan.pdf');
      toast({ message: 'تم حفظ خطتك بصيغة PDF' });
    } catch (e) {
      if ((e as { code?: string })?.code === 'declined') return;
      console.error(e);
      toast({ message: isFramed ? 'تعذّر تنزيل ملف PDF من هذه الصفحة. افتحها في المتصفح مباشرة وحاول مرة أخرى.' : 'تعذّر إنشاء ملف PDF، حاول مرة أخرى.' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="page !pt-6 md:!pt-12 print:!p-0">
      {/* actions */}
      <div className="mx-auto mb-8 flex max-w-4xl flex-wrap items-center gap-2 print:hidden">
        <Button onClick={downloadPdf} disabled={exporting}>
          <Download size={17} />
          {exporting ? 'جارٍ تجهيز الملف…' : 'تحميل PDF'}
        </Button>
        {canPrint && (
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={17} />
            طباعة
          </Button>
        )}
        <Button variant="ghost" onClick={() => go('goals')} className="ms-auto">
          <Pencil size={16} />
          تعديل الأهداف
        </Button>
      </div>

      <div ref={docRef} className="mx-auto max-w-4xl space-y-6 [&.exporting]:space-y-0">
        {/* cover */}
        <section data-pdf-section className="avoid-break overflow-hidden rounded-panel bg-brand px-7 py-10 text-white md:px-14 md:py-16">
          <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
            <div>
              <Logo invert className="mb-8 w-[120px] md:w-[150px]" />
              <p className="text-[14px] text-white/70">خطة سنوية</p>
              <h1 className="mt-3 font-display text-[30px] font-medium leading-[1.4] md:text-[44px]">{d.name ? `خطة ${d.name} لعام 2027` : 'خطتي لعام 2027'}</h1>
              <p className="mt-4 max-w-md text-[15px] leading-8 text-white/80">سنة أحقق فيها أحلامي.</p>
            </div>
            <div className="flex flex-col items-start gap-2 md:items-end">
              <Illustration name="summary" bare className="w-28 md:w-36" />
            <p dir="ltr" className="font-display text-[96px] font-semibold leading-[0.85] tracking-[-0.05em] text-white md:text-[150px]" aria-hidden>
              2027
            </p>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 border-t border-white/20 pt-6 text-[13px] text-white/75">
            <span>{countLabel(d.goals.length, 'هدف واحد', 'هدفان', 'أهداف', 'هدفًا')}</span>
            <span>{countLabel(allTasks.length, 'خطوة واحدة', 'خطوتان', 'خطوات', 'خطوة')}</span>
            <span>{countLabel(d.habits.length, 'عادة واحدة', 'عادتان', 'عادات', 'عادة')}</span>
            <span>اكتملت الخطة بنسبة {fmt(pct)}٪</span>
          </div>
        </section>

        {/* vision */}
        <DocSection title="رؤيتي لعام 2027" step="vision" go={go} empty={!visionAnswers.length} emptyText="لم تكتب رؤيتك بعد. خمسة أسئلة قصيرة تساعدك على رؤية السنة بوضوح.">
          <div className="grid gap-x-10 gap-y-7 md:grid-cols-2">
            {visionAnswers.map((q) => (
              <div key={q.id} className="avoid-break">
                <h3 className="text-[13px] text-mocha-ink">{q.text}</h3>
                <p className="mt-2 whitespace-pre-line text-[15px] leading-8 text-ink">{d.vision[q.id]}</p>
              </div>
            ))}
          </div>
        </DocSection>

        {/* goals */}
        <DocSection title="أهدافي" step="goals" go={go} empty={!d.goals.length} emptyText="لم تضف أهدافًا بعد. ابدأ بجانب واحد يهمك.">
          <div className="space-y-8">
            {cats.map((c) => (
              <div key={c.id} className="avoid-break">
                <h3 className="flex items-center gap-2.5 text-[15px] font-medium text-cocoa">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sand-soft">
                    <Icon name={c.icon} size={16} />
                  </span>
                  {c.title}
                </h3>
                <ul className="mt-3 divide-y divide-sand border-y border-sand">
                  {d.goals
                    .filter((g) => g.categoryId === c.id)
                    .map((g) => (
                      <li key={g.id} className="py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex-1 text-[15px] font-medium text-ink">{g.title}</span>
                          <PriorityTag p={g.priority} />
                          {g.deadline !== null && <span className="text-[12px] text-ink-faint">{MONTHS[g.deadline]} 2027</span>}
                        </div>
                        {g.why && <p className="mt-1.5 text-[14px] leading-7 text-ink-muted">{g.why}</p>}
                        {g.outcome && <p className="mt-1 text-[13px] leading-6 text-ink-muted"><span className="text-ink-faint">النتيجة: </span>{g.outcome}</p>}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </DocSection>

        {/* board */}
        <DocSection title="لوحة أحلامي" step="board" go={go} empty={!d.board.length} emptyText="لوحتك فارغة. أضف صورًا وكلمات تلهمك.">
          <div className="grid grid-flow-row-dense auto-rows-[72px] grid-cols-4 gap-2.5 md:auto-rows-[92px]">
            {d.board.map((b) => (
              <div key={b.id} className={cx('overflow-hidden rounded-2xl bg-sand-soft', sizeClass(b.size))}>
                <TileContent item={b} compact />
              </div>
            ))}
          </div>
        </DocSection>

        {/* plan */}
        <DocSection title="خطتي السنوية" step="plan" go={go} empty={!d.goals.some((g) => g.quarter)} emptyText="لم توزّع أهدافك على أرباع السنة بعد.">
          <YearRuler value={allTasks.length ? Math.round((allTasks.filter((t) => t.done).length / allTasks.length) * 100) : 0} showLabels className="mb-8" />
          <div className="grid gap-4 md:grid-cols-2">
            {QUARTERS.map((q) => {
              const qGoals = d.goals.filter((g) => g.quarter === q.id);
              return (
                <div key={q.id} className="avoid-break rounded-card bg-sand-soft/70 p-5">
                  <h3 className="text-[15px] font-medium text-cocoa">{q.label}</h3>
                  <p className="text-[12px] text-ink-faint">{q.months}</p>
                  {qGoals.length ? (
                    <ul className="mt-4 space-y-4">
                      {qGoals.map((g) => (
                        <li key={g.id}>
                          <p className="text-[14px] font-medium text-ink">{g.title}</p>
                          {g.tasks.length > 0 && (
                            <ul className="mt-1.5 space-y-1">
                              {g.tasks.map((t) => (
                                <li key={t.id} className="flex items-start gap-2 text-[13px] leading-6">
                                  <span className={cx('mt-[5px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border', t.done ? 'border-brand bg-brand text-white' : 'border-mocha-soft')}>
                                    {t.done && <Check size={9} strokeWidth={3} />}
                                  </span>
                                  <span className={t.done ? 'text-ink-faint line-through' : 'text-ink-muted'}>{t.text}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-[13px] text-ink-faint">لا أهداف في هذا الربع.</p>
                  )}
                </div>
              );
            })}
          </div>
        </DocSection>

        {/* habits */}
        <DocSection title="عاداتي" step="habits" go={go} empty={!d.habits.length} emptyText="لم تضف عادات بعد. عادة واحدة تكفي للبداية.">
          <ul className="grid gap-3 sm:grid-cols-2">
            {d.habits.map((h) => {
              const s = habitStats(h);
              return (
                <li key={h.id} className="avoid-break flex items-center gap-4 rounded-card border border-sand p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sand-soft text-cocoa">
                    <Icon name={h.icon === 'heart' ? 'love' : h.icon} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-ink">{h.name}</p>
                    <p className="text-[12px] text-ink-faint">{daysLabel(h.days)}</p>
                  </div>
                  <div className="text-left text-[12px] leading-5 text-ink-muted">
                    <p>التزام {fmt(s.rate)}٪</p>
                    <p>{fmt(s.streak)} أيام متتالية</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </DocSection>

        {/* letter */}
        <DocSection title="رسالتي إلى نفسي في نهاية 2027" step="letter" go={go} empty={!d.letter.trim()} emptyText="لم تكتب رسالتك بعد. اكتبها الآن واقرأها في آخر يوم من السنة.">
          <div className="rounded-card bg-sand-soft/60 px-6 py-7 md:px-10 md:py-9">
            <p className="font-display text-[18px] font-medium text-cocoa">إلى {d.name || 'نفسي'}،</p>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-9 text-ink">{d.letter}</p>
          </div>
        </DocSection>

        {/* closing */}
        <section data-pdf-section className="avoid-break px-4 py-14 text-center md:py-20">
          <p className="mx-auto max-w-2xl font-display text-[22px] font-medium leading-[1.8] text-cocoa md:text-[30px]">{CLOSING_LINE}</p>
          {d.name && <p className="mt-6 text-[14px] text-mocha-ink">{d.name}</p>}
        </section>
      </div>

      <div className="mx-auto mt-4 flex max-w-4xl flex-col items-center gap-3 border-t border-sand pt-10 text-center print:hidden">
        <p className="text-[14px] text-ink-muted">خطتك محفوظة على هذا الجهاز. ارجع إليها متى شئت، وعدّل ما تحتاج إليه.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => go('goals')}>
            الرجوع إلى أهدافي
          </Button>
          <Button variant="ghost" onClick={() => go('habits')}>
            تسجيل عادات اليوم
          </Button>
        </div>
      </div>
    </div>
  );
}

function DocSection({ title, step, go, empty, emptyText, children }: { title: string; step: StepId; go: (s: StepId) => void; empty: boolean; emptyText: string; children: ReactNode }) {
  return (
    <section data-pdf-section className="rounded-panel border border-sand bg-white px-6 py-8 md:px-12 md:py-10 print:border-0 print:px-0">
      <header className="mb-7 flex items-center justify-between gap-4">
        <h2 className="font-display text-[20px] font-medium text-cocoa md:text-[24px]">{title}</h2>
        <button
          type="button"
          data-noexport
          onClick={() => go(step)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-ink-muted transition-colors hover:bg-sand-soft hover:text-cocoa print:hidden"
        >
          <Pencil size={14} />
          تعديل
        </button>
      </header>
      {empty ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-sand-deep px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] text-ink-faint">{emptyText}</p>
          <button type="button" data-noexport onClick={() => go(step)} className="text-[13px] font-medium text-cocoa underline-offset-4 hover:underline print:hidden">
            أكمل هذا القسم
          </button>
        </div>
      ) : (
        children
      )}
    </section>
  );
}
