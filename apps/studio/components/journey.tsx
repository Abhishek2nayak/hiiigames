import { Check } from "lucide-react";

const STAGES = ["Account", "Studio name", "Your game", "Review"];

/** Where a new developer is on the way to a published game. */
export function Journey({ at }: { at: number }) {
  return (
    <ol aria-label="Your progress" className="mb-7 grid grid-cols-4 gap-2">
      {STAGES.map((name, i) => (
        <li key={name} aria-current={i === at ? "step" : undefined} className={i > at ? "text-muted" : ""}>
          <span className={`block h-1.5 -skew-x-12 ${i <= at ? "bg-sun" : "bg-white/15"}`} />
          <span className="mt-2 flex items-center gap-1.5 text-sm font-semibold">{i < at && <Check size={15} strokeWidth={3} aria-label="Done" className="shrink-0 text-good" />}{name}</span>
        </li>
      ))}
    </ol>
  );
}
