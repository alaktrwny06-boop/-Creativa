import { useEffect, useState } from 'react';

/** Current time, refreshed every `ms` (default 30 s) so countdowns stay live. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    const v = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', v);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', v);
    };
  }, [ms]);
  return now;
}
