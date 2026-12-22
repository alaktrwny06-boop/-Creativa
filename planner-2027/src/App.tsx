import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
import { STEPS } from './lib/content';
import { StepNavProvider, useHashStep, useStepNav } from './lib/nav';
import type { StepId } from './lib/types';
import { usePlanner } from './store/planner';
import { TopBar } from './components/TopBar';
import { ToastProvider } from './components/Overlay';
import { Splash } from './components/Splash';
import { Button } from './components/ui';
import { Welcome } from './steps/Welcome';
import { Intro } from './steps/Intro';
import { Reflect, Vision } from './steps/Questions';
import { Goals } from './steps/Goals';
import { Board } from './steps/Board';
import { Plan } from './steps/Plan';
import { Habits } from './steps/Habits';
import { Letter } from './steps/Letter';
import { Summary } from './steps/Summary';

const VIEWS: Record<Exclude<StepId, 'welcome'>, () => JSX.Element> = {
  intro: Intro,
  reflect: Reflect,
  vision: Vision,
  goals: Goals,
  board: Board,
  plan: Plan,
  habits: Habits,
  letter: Letter,
  summary: Summary,
};

export default function App() {
  const { step, direction, go } = useHashStep();
  const markVisited = usePlanner((s) => s.markVisited);
  const reduce = useReducedMotion();
  useEffect(() => markVisited(step), [step, markVisited]);

  return (
    <ToastProvider>
      <StepNavProvider go={go}>
        <Splash />
        {step === 'welcome' ? (
          <Welcome go={go} />
        ) : (
          <div className="flex min-h-dvh flex-col">
            <TopBar step={step} go={go} />
            <main className="flex-1">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.div
                  key={step}
                  custom={direction}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: direction * -28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, x: direction * 28 }}
                  transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}
                >
                  <StepView step={step} />
                </motion.div>
              </AnimatePresence>
            </main>
            <StepFooter step={step} />
          </div>
        )}
      </StepNavProvider>
    </ToastProvider>
  );
}

function StepView({ step }: { step: Exclude<StepId, 'welcome'> }) {
  const View = VIEWS[step];
  return <View />;
}

function StepFooter({ step }: { step: Exclude<StepId, 'welcome'> }) {
  const { handlers, nextLabel, go } = useStepNav();
  const idx = STEPS.findIndex((s) => s.id === step);
  const prev = idx > 0 ? STEPS[idx - 1].id : 'welcome';
  const next = STEPS[idx + 1]?.id;

  const onNext = () => {
    if (handlers.current?.next?.()) return;
    if (next) go(next);
  };
  const onBack = () => {
    if (handlers.current?.back?.()) return;
    go(prev);
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  if (step === 'summary') return null;

  const label = nextLabel ?? (next === 'summary' ? 'عرض خطتي' : 'التالي');
  return (
    <footer className="sticky bottom-0 z-30 border-t border-sand/70 bg-cream/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Button variant="ghost" onClick={onBack}>
          <ArrowRight size={18} />
          السابق
        </Button>
        <span className="hidden text-[12px] text-ink-faint md:block">Ctrl + Enter للانتقال إلى التالي</span>
        <Button onClick={onNext} className="min-w-[140px]">
          {label}
          <ArrowLeft size={18} />
        </Button>
      </div>
    </footer>
  );
}
