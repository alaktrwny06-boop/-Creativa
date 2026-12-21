import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { STEPS } from './content';
import type { StepId } from './types';

const VALID: StepId[] = ['welcome', ...STEPS.map((s) => s.id)];
const LAST_KEY = 'planner-2027:last-step';

function readHash(): StepId {
  const h = window.location.hash.replace(/^#\/?/, '') as StepId;
  return VALID.includes(h) ? h : 'welcome';
}

export function useHashStep() {
  const [step, setStep] = useState<StepId>(readHash);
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
    if (step !== 'welcome') localStorage.setItem(LAST_KEY, step);
    window.scrollTo({ top: 0 });
  }, [step]);
  const go = useCallback((s: StepId) => {
    window.location.hash = `/${s}`;
  }, []);
  return { step, direction, go };
}

export const lastVisitedStep = (): StepId | null => {
  const v = localStorage.getItem(LAST_KEY) as StepId | null;
  return v && VALID.includes(v) ? v : null;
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
  go: (s: StepId) => void;
}
const Ctx = createContext<NavCtx | null>(null);

export function StepNavProvider({ children, go }: { children: ReactNode; go: (s: StepId) => void }) {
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
