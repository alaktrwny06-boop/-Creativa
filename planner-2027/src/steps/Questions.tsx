import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { REFLECTION_QUESTIONS, VISION_QUESTIONS, type Question } from '../lib/content';
import { useStepHandlers } from '../lib/nav';
import type { StepId } from '../lib/types';
import { usePlanner } from '../store/planner';
import { StepHeader } from '../components/StepHeader';
import { AutoTextarea } from '../components/ui';
import { cx, fmt, wordCount } from '../lib/utils';

function QuestionFlow({ step, section, questions, finalLabel }: { step: StepId; section: 'reflection' | 'vision'; questions: Question[]; finalLabel: string }) {
  const answers = usePlanner((s) => s[section]);
  const setAnswer = usePlanner((s) => s.setAnswer);
  const name = usePlanner((s) => s.name);
  const reduce = useReducedMotion();
  // start at the first unanswered question
  const [i, setI] = useState(() => {
    const first = questions.findIndex((q) => !(answers[q.id] ?? '').trim());
    return first < 0 ? 0 : first;
  });
  const [dir, setDir] = useState(1);
  const ref = useRef<HTMLTextAreaElement>(null);
  const q = questions[i];
  const value = answers[q.id] ?? '';
  const isLast = i === questions.length - 1;

  const move = (to: number) => {
    setDir(to > i ? 1 : -1);
    setI(to);
  };

  useEffect(() => {
    const t = setTimeout(() => ref.current?.focus({ preventScroll: true }), 350);
    return () => clearTimeout(t);
  }, [i]);

  useStepHandlers({
    next: () => {
      if (!isLast) {
        move(i + 1);
        return true;
      }
      return false;
    },
    back: () => {
      if (i > 0) {
        move(i - 1);
        return true;
      }
      return false;
    },
    nextLabel: isLast ? finalLabel : value.trim() ? 'السؤال التالي' : 'تخطَّ السؤال',
  });

  const answeredCount = questions.filter((x) => (answers[x.id] ?? '').trim()).length;

  return (
    <div className="page">
      <StepHeader step={step}>
        {step === 'reflect' && name && <p className="mt-3 text-[14px] text-mocha-ink">خذ وقتك يا {name}.</p>}
      </StepHeader>

      <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-16">
        {/* question index */}
        <nav aria-label="الأسئلة" className="order-2 lg:order-1">
          <p className="mb-3 text-[12px] text-ink-faint">
            أجبت عن {fmt(answeredCount)} من {fmt(questions.length)}
          </p>
          <ol className="flex gap-2 lg:flex-col lg:gap-1">
            {questions.map((x, k) => {
              const done = !!(answers[x.id] ?? '').trim();
              return (
                <li key={x.id} className="flex-1 lg:flex-none">
                  <button
                    type="button"
                    onClick={() => move(k)}
                    aria-current={k === i ? 'step' : undefined}
                    aria-label={`السؤال ${k + 1}: ${x.text}`}
                    className={cx(
                      'group flex w-full items-center gap-3 rounded-xl text-start transition-colors lg:px-3 lg:py-2.5',
                      k === i ? 'lg:bg-white lg:shadow-[0_1px_2px_rgba(33,37,41,0.06)]' : 'lg:hover:bg-sand-soft',
                    )}
                  >
                    <span
                      className={cx(
                        'h-1.5 w-full rounded-full transition-colors lg:h-2 lg:w-2 lg:shrink-0',
                        k === i ? 'bg-brand' : done ? 'bg-mocha' : 'bg-sand-deep',
                      )}
                    />
                    <span className={cx('hidden truncate text-[13px] lg:block', k === i ? 'text-cocoa' : 'text-ink-muted')}>{x.text}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* current question */}
        <div className="order-1 max-w-prose lg:order-2">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={q.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: dir * 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: dir * -10 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <p className="text-[13px] text-mocha-ink">
                السؤال {fmt(i + 1)} من {fmt(questions.length)}
              </p>
              <label htmlFor={`q-${q.id}`} className="mt-3 block font-display text-[22px] font-medium leading-[1.6] text-ink md:text-[28px]">
                {q.text}
              </label>
              <p className="mt-2 text-[14px] text-ink-faint">{q.hint}</p>
              <AutoTextarea
                id={`q-${q.id}`}
                ref={ref}
                minRows={5}
                value={value}
                onChange={(e) => setAnswer(section, q.id, e.target.value)}
                placeholder="اكتب هنا…"
                className="paper mt-6 !rounded-none !border-0 !border-b !border-sand !bg-transparent !px-0 !py-0 text-[17px] !shadow-none"
              />
              <div className="mt-3 flex items-center justify-between text-[12px] text-ink-faint">
                <span>{value.trim() ? `${fmt(wordCount(value))} كلمة` : 'السؤال اختياري، ويمكنك تخطّيه'}</span>
                {i > 0 && (
                  <button type="button" className="hover:text-cocoa" onClick={() => move(i - 1)}>
                    السؤال السابق
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export const Reflect = () => <QuestionFlow step="reflect" section="reflection" questions={REFLECTION_QUESTIONS} finalLabel="إلى رؤيتي" />;
export const Vision = () => <QuestionFlow step="vision" section="vision" questions={VISION_QUESTIONS} finalLabel="إلى أهدافي" />;
