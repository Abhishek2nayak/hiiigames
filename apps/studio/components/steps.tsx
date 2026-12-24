import { Check } from "lucide-react";
import { Link } from "react-router";
import type { StudioGame, Version } from "@/lib/types";

/** What is left before this game can go to a reviewer, in order. */
export function Steps({ game, twoStep, version, busy, onOpen, onSend }: { game: StudioGame; twoStep: boolean; version: Version | undefined; busy: boolean; onOpen: (tab: "Versions" | "Store page") => void; onSend: (version: Version) => void }) {
  const { draft } = game;
  const steps: { name: string; todo: string; done: boolean; tab?: "Versions" | "Store page"; href?: string }[] = [
    { name: "Checked ZIP", todo: "Upload it", done: Boolean(version), tab: "Versions" },
    { name: "Store page", todo: "Write it", done: Boolean(draft.tagline && draft.description && draft.controls.length), tab: "Store page" },
    { name: "Cover image", todo: "Add one", done: Boolean(draft.cover), tab: "Store page" },
    { name: "Two-step sign-in", todo: "Turn it on", done: twoStep, href: "/account" },
  ];
  const left = steps.filter((s) => !s.done).length;
  const next = steps.findIndex((s) => !s.done);
  return (
    <section className="rays mt-6 rounded-[28px] bg-[#ffd23f] p-4 sm:p-6" style={{ "--rays-y": "0%" } as React.CSSProperties} aria-labelledby="steps">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="steps" className="text-2xl sm:text-3xl">{left ? `${left} ${left === 1 ? "step" : "steps"} until you can send it` : "Everything is ready"}</h2>
        <button type="button" className="btn btn-large enabled:bg-ink enabled:text-white enabled:[--edge:#050d2b] enabled:bg-none" disabled={busy || left > 0} onClick={() => version && onSend(version)}>Send for review</button>
      </div>
      <ol className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, i) => {
          const body = (
            <>
              <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-[13px] font-display text-lg ${step.done ? "bg-good text-white" : "bg-raised"}`}>{step.done ? <Check size={22} strokeWidth={3} className="pop-in" /> : i + 1}</span>
              <span className="min-w-0 text-left leading-5"><span className="block font-semibold">{step.name}</span><span className={`text-sm ${step.done ? "text-good" : "text-soft underline underline-offset-2"}`}>{step.done ? "Done" : step.todo}</span></span>
            </>
          );
          const shape = `flex w-full items-center gap-3 rounded-[18px] bg-card p-2.5 transition-transform hover:-translate-y-0.5 active:scale-[0.98] ${i === next ? "shadow-[0_0_0_3px_var(--color-ink)]" : ""}`;
          return <li key={step.name}>{step.href ? <Link to={step.href} className={shape}>{body}</Link> : <button type="button" className={shape} onClick={() => onOpen(step.tab!)}>{body}</button>}</li>;
        })}
      </ol>
    </section>
  );
}
