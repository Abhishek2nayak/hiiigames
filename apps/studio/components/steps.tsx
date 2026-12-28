import { Check } from "lucide-react";
import { Link } from "react-router";
import type { StudioGame, Version } from "@/lib/types";

/** What is left before this game can go to a reviewer, in order. */
export function Steps({ game, twoStep, version, busy, onOpen, onSend }: { game: StudioGame; twoStep: boolean; version: Version | undefined; busy: boolean; onOpen: (tab: "Versions" | "Store page") => void; onSend: (version: Version) => void }) {
  const { draft } = game;
  const steps: { name: string; todo: string; done: boolean; tab?: "Versions" | "Store page"; href?: string }[] = [
    { name: "Checked ZIP", todo: "Upload a ZIP", done: Boolean(version), tab: "Versions" },
    { name: "Store page", todo: "Describe your game", done: Boolean(draft.tagline && draft.description && draft.controls.length), tab: "Store page" },
    { name: "Cover image", todo: "Add a cover", done: Boolean(draft.cover), tab: "Store page" },
    { name: "Two-step sign-in", todo: "Turn on two-step", done: twoStep, href: "/account" },
  ];
  const left = steps.filter((s) => !s.done).length;
  const next = steps.findIndex((s) => !s.done);
  const go = steps[next];
  const act = "btn btn-primary btn-large";
  return (
    <section className="mt-8" style={{ "--tint": left ? "#2b7bff" : "#2fd08f" } as React.CSSProperties} aria-labelledby="steps">
      <div className="frame"><div className="frame-in lit p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <h2 id="steps" className="poster text-4xl sm:text-5xl">{left ? `${left} ${left === 1 ? "step" : "steps"} to go` : "Ready to send"}</h2>
          <div className="flex flex-wrap gap-2.5">
            {go && (go.href ? <Link to={go.href} className={act}>Next: {go.todo}</Link> : <button type="button" className={act} onClick={() => onOpen(go.tab!)}>Next: {go.todo}</button>)}
            <button type="button" className={left ? "btn btn-large" : act} disabled={busy || left > 0} onClick={() => version && onSend(version)}>Send for review</button>
          </div>
        </div>
        <ol className="mt-6 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((step, i) => {
            const body = (
              <>
                <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-[11px] font-display text-lg ${step.done ? "bg-good text-ink" : i === next ? "bg-sun text-ink" : "bg-white/14"}`}>{step.done ? <Check size={22} strokeWidth={3} className="pop-in" /> : i + 1}</span>
                <span className="min-w-0 text-left leading-5"><span className="block font-semibold">{step.name}</span><span className={`text-sm ${step.done ? "text-good" : "text-soft"}`}>{step.done ? "Done" : step.todo}</span></span>
              </>
            );
            const shape = `flex w-full items-center gap-3 rounded-[15px] bg-black/35 p-2.5 transition-colors hover:bg-black/55 ${i === next ? "shadow-[inset_0_0_0_2px_var(--color-sun)]" : ""}`;
            return <li key={step.name}>{step.href ? <Link to={step.href} className={shape}>{body}</Link> : <button type="button" className={shape} onClick={() => onOpen(step.tab!)}>{body}</button>}</li>;
          })}
        </ol>
      </div></div>
    </section>
  );
}
