import { CircleAlert, TriangleAlert } from "lucide-react";
import type { Finding } from "@/lib/types";

export function Findings({ list }: { list: Finding[] }) {
  if (!list.length) return null;
  return (
    <ul className="mt-3 space-y-1.5">
      {list.map(({ level, message }) => {
        const Icon = level === "error" ? CircleAlert : TriangleAlert;
        return <li key={message} className="flex gap-2 text-soft"><Icon size={16} strokeWidth={1.75} aria-label={level === "error" ? "Problem" : "Note"} className={`mt-[3px] shrink-0 ${level === "error" ? "text-bad" : "text-sun"}`} /><span className="min-w-0 break-words">{message}</span></li>;
      })}
    </ul>
  );
}
