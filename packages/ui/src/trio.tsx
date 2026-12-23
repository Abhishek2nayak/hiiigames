const COLORS = ["#ff5a2b", "#ffc21a", "#12b5e5"];

/** The product name. Its three i's are our characters. */
export function Wordmark({ suffix = "games" }: { suffix?: string }) {
  return (
    <span className="wordmark flex items-end font-display text-[27px] leading-none">
      h
      <svg viewBox="0 -8 214 140" className="mx-0.5 mb-[3px] h-[25px] overflow-visible" aria-hidden="true">
        {COLORS.map((color, i) => (
          <g key={color} transform={`translate(${i * 77} 0)`}><g fill={color}><circle cx="30" cy="20" r="23" /><rect y="50" width="60" height="82" rx="22" /></g></g>
        ))}
      </svg>
      {suffix}
    </span>
  );
}
