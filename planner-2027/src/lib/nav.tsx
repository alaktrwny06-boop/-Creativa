import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { STEPS } from './content';
import type { Route, StepId } from './types';

export const TAB_ROUTES: Route[] = ['today', 'calendar', 'tasks', 'tracker', 'finance', 'health', 'journey', 'summary'];
const VALID: Route[] = ['welcome', ...TAB_ROUTES, ...STEPS.map((s) => s.id)];
const LAST_KEY = 'planner-2027:last-step';
const ONBOARDED = 'planner-2027:onboarded';

export const isTab = (r: Route) => TAB_ROUTES.includes(r);

/** First open → welcome; afterwards the app opens on «اليوم». */
function readHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '') as Route;
  if (VALID.includes(h)) return h;
  return localStorage.getItem(ONBOARDED) ? 'today' : 'welcome';
}

export function useHashStep() {
  const [step, setStep] = useState<Route>(readHash);
  const [direction, setDirection] = useState(1);
  useEffect(() => {
    const onHash = () => {
      const next = readHash();
      setStep((prev) => {
        setDirection(VALID.indexOf(next) >= VALID.indexOf(prev) ? 1 : -1);
        return next;
      });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (step !== 'welcome') localStorage.setItem(ONBOARDED, '1');
    if (STEPS.some((s) => s.id === step)) localStorage.setItem(LAST_KEY, step);
    window.scrollTo({ top: 0 });
  }, [step]);
  const go = useCallback((s: Route) => {
    window.location.hash = s;
  }, []);
  return { step, direction, go };
}

export const lastVisitedStep = (): StepId | null => {
  const v = localStorage.getItem(LAST_KEY) as StepId | null;
  return v && STEPS.some((s) => s.id === v) ? v : null;
};

/* Steps with inner sub-steps (question flows) can intercept the footer's next/back. */
interface Handlers {
  next?: () => boolean;
  back?: () => boolean;
  nextLabel?: string;
}
interface NavCtx {
  register: (h: Handlers | null) => void;
  handlers: React.MutableRefObject<Handlers | null>;
  nextLabel?: string;
  go: (s: Route) => void;
}
const Ctx = createContext<NavCtx | null>(null);

export function StepNavProvider({ children, go }: { children: ReactNode; go: (s: Route) => void }) {
  const handlers = useRef<Handlers | null>(null);
  const [nextLabel, setNextLabel] = useState<string | undefined>();
  const register = useCallback((h: Handlers | null) => {
    handlers.current = h;
    setNextLabel(h?.nextLabel);
  }, []);
  return <Ctx.Provider value={{ register, handlers, nextLabel, go }}>{children}</Ctx.Provider>;
}

export function useStepNav() {
  const c = useContext(Ctx);
  if (!c) throw new Error('StepNavProvider missing');
  return c;
}

export function useStepHandlers(h: Handlers) {
  const { register } = useStepNav();
  const ref = useRef(h);
  ref.current = h;
  useEffect(() => {
    register({
      next: () => ref.current.next?.() ?? false,
      back: () => ref.current.back?.() ?? false,
      nextLabel: h.nextLabel,
    });
  }, [register, h.nextLabel]);
  useEffect(() => () => register(null), [register]);
}
