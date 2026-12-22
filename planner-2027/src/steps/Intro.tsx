import { useRef, useState } from 'react';
import { STEPS } from '../lib/content';
import { useStepHandlers } from '../lib/nav';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { Illustration } from '../components/Illustrations';
import { cx, fmt } from '../lib/utils';

export function Intro() {
  const name = usePlanner((s) => s.name);
  const setName = usePlanner((s) => s.setName);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useStepHandlers({
    next: () => {
      if (!name.trim()) {
        setError('اكتب اسمك أو لقبك لنكمل. يظهر على خطتك فقط ولا يُرسل إلى أي مكان.');
        inputRef.current?.focus();
        return true;
      }
      return false;
    },
  });

  const journey = STEPS.filter((s) => s.id !== 'intro');

  return (
    <div className="page">
      <div className="grid gap-16 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
        <div>
          <StepHeader step="intro" art={false} />
          <label htmlFor="name" className="sr-only">اسمك</label>
          <input
            id="name"
            ref={inputRef}
            value={name}
            autoFocus
            autoComplete="given-name"
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) window.location.hash = 'reflect';
            }}
            placeholder="اسمك هنا"
            aria-invalid={!!error}
            aria-describedby="name-msg"
            className={cx(
              'w-full border-0 border-b-2 bg-transparent pb-3 font-display text-[32px] font-medium text-cocoa placeholder:text-sand-deep focus:outline-none md:text-[44px]',
              error ? 'border-[#C2334D]' : 'border-sand focus:border-brand',
            )}
          />
          <p id="name-msg" role={error ? 'alert' : undefined} className={cx('mt-3 text-[14px]', error ? 'text-[#C2334D]' : 'text-ink-faint')}>
            {error || (name.trim() ? `أهلًا ${name.trim()}، رحلتك محفوظة على هذا الجهاز فقط.` : 'كل ما تكتبه يُحفظ على جهازك تلقائيًا.')}
          </p>
        </div>

        <aside className="rounded-panel border border-sand bg-white/70 p-7 backdrop-blur md:p-9">
          <Illustration name="intro" className="-mt-2 mb-4 w-36" />
          <h2 className="text-[15px] font-medium text-cocoa">ما ينتظرك في الرحلة</h2>
          <p className="mt-1 text-[13px] text-ink-faint">ثماني محطات، ويمكنك تخطّي أي سؤال والعودة إليه متى شئت.</p>
          <ol className="mt-6 space-y-0">
            {journey.map((s, i) => (
              <li key={s.id} className="relative flex gap-4 pb-5 last:pb-0">
                {i < journey.length - 1 && <span className="absolute right-[11px] top-7 h-[calc(100%-20px)] w-px bg-sand" aria-hidden />}
                <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-sand-deep bg-cream text-[11px] text-ink-muted">
                  {fmt(i + 1)}
                </span>
                <span className="pt-0.5 text-[14px] text-ink">{s.label}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
