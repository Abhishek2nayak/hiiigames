const COLORS = ["#ff5a3c", "#ffb800", "#1fc7a0"];

/** The product name. Its three i's are our characters. */
export function Wordmark({ suffix = "games" }: { suffix?: string }) {
  return (
    <span className="flex items-end font-display text-[28px] leading-none font-semibold">
      h
      <svg viewBox="0 0 214 132" className="mx-0.5 mb-1 h-6" aria-hidden="true">
        {COLORS.map((color, i) => (
          <g key={color} transform={`translate(${i * 77} 0)`}>
            <circle cx="30" cy="22" r="21" fill={color} />
            <rect y="48" width="60" height="84" rx="19" fill={color} />
          </g>
        ))}
      </svg>
      {suffix}
    </span>
  );
}
