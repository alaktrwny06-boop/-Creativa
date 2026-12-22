import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';

const KEY = 'planner-2027:splash-seen';

/** Opening screen: the brand logo comes first, once per browser session. */
export function Splash() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem(KEY);
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* storage unavailable */
    }
    const t = setTimeout(() => setShow(false), reduce ? 700 : 1900);
    return () => clearTimeout(t);
  }, [show, reduce]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-white"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
          onClick={() => setShow(false)}
          role="presentation"
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <Logo className="w-[min(72vw,360px)]" />
          </motion.div>
          <motion.span
            className="mt-10 block h-[3px] w-[min(40vw,180px)] origin-right rounded-full bg-sun"
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.5, duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
          />
          <motion.p
            className="mt-5 text-[14px] text-ink-muted"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            2027 | سنة أحقق فيها أحلامي
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
