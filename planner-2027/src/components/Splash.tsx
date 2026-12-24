import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';

/** Opening screen: only the logo, every time the site is opened. Tap to skip. */
export function Splash({ hold = false }: { hold?: boolean }) {
  const reduce = useReducedMotion();
  const [timeUp, setTimeUp] = useState(false);
  const show = hold || !timeUp;
  const setShow = (v: boolean) => setTimeUp(!v);

  useEffect(() => {
    const t = setTimeout(() => setShow(false), reduce ? 600 : 1600);
    return () => clearTimeout(t);
  }, [reduce]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-white"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
          onClick={() => setShow(false)}
          role="presentation"
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? undefined : { scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          >
            <Logo className="w-[min(68vw,340px)]" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
