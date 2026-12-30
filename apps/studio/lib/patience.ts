import { useCallback, useEffect, useRef, useState } from "react";

const FIRST = 5000, LONGEST = 60_000, GIVE_UP = 10 * 60_000;

/**
 * Looks again while something is being checked: after 5 seconds, then less and less often, and not while nobody sees the page.
 * After ten minutes it stops, because an open tab would otherwise use up the free requests of the day. `tired` is true then.
 */
export function usePatience(waiting: boolean, look: () => Promise<unknown>) {
  const [tired, setTired] = useState(false);
  const [turn, setTurn] = useState(0);
  const latest = useRef(look);
  latest.current = look;
  useEffect(() => {
    if (!waiting) return;
    const began = Date.now();
    let wait = FIRST, timer = 0, last = Date.now();
    const ask = () => { last = Date.now(); void latest.current(); };
    const later = () => {
      if (Date.now() - began > GIVE_UP) return setTired(true);
      timer = window.setTimeout(() => { if (!document.hidden) ask(); later(); }, wait);
      wait = Math.min(wait * 1.4, LONGEST);
    };
    const back = () => { if (!document.hidden && Date.now() - last > FIRST) ask(); };
    later();
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [waiting, turn]);
  const again = useCallback(() => { setTired(false); setTurn((n) => n + 1); void latest.current(); }, []);
  return { tired: tired && waiting, again };
}
