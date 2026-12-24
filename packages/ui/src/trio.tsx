const COLORS = ["#ff5a2b", "#ffc21a", "#12b5e5"];

/** The outline of a bowling pin, 84 wide and 190 high around its middle. */
export const PIN = "M0-94C18-94 27-82 27-67 27-52 16-44 17-30 18-10 42 4 42 34 42 60 30 78 27 90 26 94 24 96 20 96H-20C-24 96-26 94-27 90-30 78-42 60-42 34-42 4-18-10-17-30-16-44-27-52-27-67-27-82-18-94 0-94Z";

/** The product name. Its three i's are bowling pins, and our characters. */
export function Wordmark({ suffix = "games" }: { suffix?: string }) {
  return (
    <span className="wordmark flex items-end font-display text-[27px] leading-none">
      h
      <svg viewBox="-44 -96 272 194" className="mx-0.5 mb-[3px] h-[31px] overflow-visible" aria-hidden="true">
        {COLORS.map((color, i) => (
          <g key={color} transform={`translate(${i * 92} 0)`}><g><path d={PIN} fill={color} /><path d="M-19-36Q0-28 19-36" fill="none" stroke="#fff" strokeWidth="13" /></g></g>
        ))}
      </svg>
      {suffix}
    </span>
  );
}
