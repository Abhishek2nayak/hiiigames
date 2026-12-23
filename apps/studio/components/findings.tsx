import { Check, CircleAlert, TriangleAlert } from "lucide-react";
import type { Finding } from "@/lib/types";

const LOOK = { error: [CircleAlert, "Problem", "text-bad"], warning: [TriangleAlert, "Note", "text-[#a85800]"], pass: [Check, "Passed", "text-good"] } as const;

function List({ items }: { items: Finding[] }) {
  return (
    <ul className="mt-2.5 space-y-2">
      {items.map(({ level, message }) => {
        const [Icon, name, color] = LOOK[level];
        return <li key={message} className="flex gap-2.5"><Icon size={20} strokeWidth={2.5} aria-label={name} className={`mt-0.5 shrink-0 ${color}`} /><span className="min-w-0 break-words">{message}</span></li>;
      })}
    </ul>
  );
}

/** What the check found. Things to act on are open, and what went well folds away. */
export function Findings({ list }: { list: Finding[] }) {
  const passed = list.filter((f) => f.level === "pass");
  const open = list.filter((f) => f.level !== "pass");
  return (
    <>
      {open.length > 0 && <List items={open} />}
      {passed.length > 0 && (
        <details className="mt-3">
          <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-good">{passed.length} {passed.length === 1 ? "check" : "checks"} passed</summary>
          <List items={passed} />
        </details>
      )}
    </>
  );
}
