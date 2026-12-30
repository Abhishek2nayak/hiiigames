import type { CSSProperties } from "react";

/** [down?, line, seconds, head start] */
const RUNS = [[false, 1, 9, 0], [true, 4, 8, 3], [false, 6, 11, 5], [true, 14, 9, 6], [false, 9, 10, 2]] as const;

/** The grid behind every page, with a few lights running along its lines. */
export const Backdrop = () => (
  <div aria-hidden className="studio-back fixed inset-0 -z-10 overflow-hidden">
    <div className="grid-lines absolute inset-y-0">
      {RUNS.map(([down, line, seconds, start], i) => <span key={i} className={`absolute ${down ? "run-down" : "run-along"}`} style={{ "--line": line, "--time": `${seconds}s`, "--start": `${-start}s` } as CSSProperties} />)}
    </div>
  </div>
);
