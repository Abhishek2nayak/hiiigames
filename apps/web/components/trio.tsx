const COLORS = ["#ff5a3c", "#ffb800", "#1fc7a0"];

/** The three i characters. `lifts` raises each dot off its head, in SVG units. */
export function Trio({ lifts = [0, 0, 0], className }: { lifts?: number[]; className?: string }) {
  const top = Math.max(...lifts);
  return (
    <svg viewBox={`0 ${-top} 214 ${132 + top}`} className={className} aria-hidden="true">
      {COLORS.map((color, i) => (
        <g key={color} transform={`translate(${i * 77} 0)`}>
          <circle cx="30" cy={22 - (lifts[i] ?? 0)} r="21" fill={color} />
          <rect y="48" width="60" height="84" rx="19" fill={color} />
          <g fill="none" stroke="#17203a" strokeWidth="3.5" strokeLinecap="round">
            <path d="M20 90q10 10 20 0" />
          </g>
          <circle cx="19" cy="75" r="4.5" fill="#17203a" />
          <circle cx="41" cy="75" r="4.5" fill="#17203a" />
        </g>
      ))}
    </svg>
  );
}
