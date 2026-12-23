"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** On narrow screens the street is wider than the window. Start in the middle, so both ends invite a swipe. */
export function StreetScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (box) box.scrollLeft = (box.scrollWidth - box.clientWidth) * 0.22;
  }, []);
  return <div ref={ref} className="scroll-row" tabIndex={-1}>{children}</div>;
}
