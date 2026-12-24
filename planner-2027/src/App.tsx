import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { stepScores } from './store/planner';
import { useToast } from './components/Overlay';
import { burst, firstTime } from './lib/celebrate';
import { STEPS } from './lib/content';
import { StepNavProvider, isTab, useHashStep, useStepNav } from './lib/nav';
import type { Route, StepId } from './lib/types';
import { TabBar } from './app/TabBar';
import { Today } from './app/Today';
import { Tasks } from './app/Tasks';
import { Journey } from './app/Journey';
import { Finance } from './app/Finance';
import { Health } from './app/Health';
import { Calendar } from './app/Calendar';
import { AuthScreen } from './app/Auth';
import { AuthProvider, useAuth } from './lib/auth';
import { usePlanner } from './store/planner';
import { TopBar } from './components/TopBar';
import { ToastProvider } from './components/Overlay';
import { Splash } from './components/Splash';
import { Backdrop } from './components/Backdrop';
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

const VIEWS: Record<Exclude<StepId, 'welcome'>, (p: object) => JSX.Element> = {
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
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

function Gate() {
  const { user, loading, recovery } = useAuth();
  return (
    <>
      <Splash hold={loading} />
      {loading ? null : !user || recovery ? (
        <ToastProvider>
          <AuthScreen />
        </ToastProvider>
      ) : (
        <Main key={user.id} />
      )}
    </>
  );
}

function Main() {
  const { step, direction, go } = useHashStep();
  const markVisited = usePlanner((s) => s.markVisited);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!isTab(step) || step === 'summary') markVisited(step as StepId);
  }, [step, markVisited]);

  return (
    <ToastProvider>
      <StepNavProvider go={go}>
        <Backdrop />
        {step === 'welcome' ? (
          <Welcome go={go} />
        ) : isTab(step) ? (
          <div className="min-h-dvh pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.main
                key={step}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
              >
                <TabView route={step} go={go} />
              </motion.main>
            </AnimatePresence>
            <TabBar route={step} go={go} />
          </div>
        ) : (
          <div className="flex min-h-dvh flex-col">
            <TopBar step={step as StepId} go={go} />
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
                  <StepView step={step as Exclude<StepId, 'welcome'>} />
                </motion.div>
              </AnimatePresence>
            </main>
            <StepFooter step={step as Exclude<StepId, 'welcome'>} />
          </div>
        )}
      </StepNavProvider>
    </ToastProvider>
  );
}

function TabView({ route, go }: { route: Route; go: (r: Route) => void }) {
  if (route === 'today') return <Today go={go} />;
  if (route === 'tasks') return <Tasks />;
  if (route === 'calendar') return <Calendar />;
  if (route === 'tracker') return <Habits variant="tab" />;
  if (route === 'finance') return <Finance />;
  if (route === 'health') return <Health />;
  if (route === 'journey') return <Journey go={go} />;
  return <Summary />;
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

  const toast = useToast();
  const nextRef = useRef<HTMLButtonElement>(null);
  const onNext = () => {
    if (handlers.current?.next?.()) return;
    const score = stepScores(usePlanner.getState())[step];
    if (score >= 1 && firstTime(step)) {
      burst(nextRef.current);
      toast({ message: `أحسنت! أنهيت محطة «${STEPS[idx].label}»` });
    }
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
    <footer className="sticky bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:px-8 print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 rounded-full border border-white bg-white/85 px-2 shadow-[0_12px_40px_-16px_rgba(137,66,254,0.45)] backdrop-blur-md">
        <Button variant="ghost" onClick={onBack}>
          <ArrowRight size={18} />
          السابق
        </Button>
        <span className="hidden text-[12px] text-ink-faint md:block">Ctrl + Enter للانتقال إلى التالي</span>
        <Button ref={nextRef} onClick={onNext} className="min-w-[140px]">
          {label}
          <ArrowLeft size={18} />
        </Button>
      </div>
    </footer>
  );
}
