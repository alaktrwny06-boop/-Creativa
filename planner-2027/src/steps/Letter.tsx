import { useRef } from 'react';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { AutoTextarea } from '../components/ui';
import { fmt, wordCount } from '../lib/utils';

const STARTERS = ['أنا فخور بك لأن…', 'أتمنى أن تكون ما زلت…', 'تذكّر اليوم الذي…', 'سامح نفسك على…', 'شكرًا لأنك لم تستسلم حين…'];

export function Letter() {
  const letter = usePlanner((s) => s.letter);
  const setLetter = usePlanner((s) => s.setLetter);
  const name = usePlanner((s) => s.name);
  const ref = useRef<HTMLTextAreaElement>(null);

  const insert = (s: string) => {
    const base = letter.trimEnd();
    const next = (base ? base + '\n\n' : '') + s.replace('…', ' ');
    setLetter(next);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
    });
  };

  return (
    <div className="page">
      <StepHeader step="letter" />
      <div className="mx-auto max-w-3xl">
        <div className="relative rounded-panel border border-sand bg-white px-6 pb-8 pt-8 shadow-[0_30px_60px_-40px_rgba(33,37,41,0.35)] md:px-14 md:pb-12 md:pt-12">
          <div className="mb-8 flex items-baseline justify-between gap-4 border-b border-sand pb-5">
            <p className="font-display text-[20px] font-medium text-cocoa md:text-[24px]">إلى {name ? name : 'نفسي'}،</p>
            <p className="text-[13px] text-ink-faint">31 ديسمبر 2027</p>
          </div>
          <label htmlFor="letter" className="sr-only">رسالتك إلى نفسك</label>
          <AutoTextarea
            id="letter"
            ref={ref}
            autoFocus
            minRows={12}
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            placeholder="ها قد وصلت…"
            className="paper !rounded-none !border-0 !bg-transparent !p-0 text-[17px] text-ink !shadow-none md:text-[18px]"
          />
          <div className="mt-6 flex items-center justify-between text-[12px] text-ink-faint">
            <span>{letter.trim() ? `${fmt(wordCount(letter))} كلمة، محفوظة تلقائيًا` : 'لا أحد سيقرأ هذه الرسالة غيرك'}</span>
            <span className="font-display text-[15px] font-medium text-mocha-ink">{name || ''}</span>
          </div>
        </div>
        <div className="mt-6">
          <p className="mb-3 text-[13px] text-ink-faint">لا تعرف من أين تبدأ؟ اختر بداية:</p>
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => insert(s)} className="rounded-full border border-sand-deep bg-white/60 px-4 py-2 text-[13px] text-ink-muted transition-colors hover:border-mocha hover:text-cocoa">
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
