"use client";

import { Field, Problem } from "@hiii/ui/form";
import { useAction } from "@hiii/ui/hooks";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { CATEGORIES, type Details } from "@/lib/types";

export function DetailsForm({ initial, action, onSave, locked = false }: { initial?: Details; action: string; onSave: (details: Omit<Details, "cover">) => Promise<unknown>; locked?: boolean }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  const [controls, setControls] = useState(() => (initial?.controls ?? [{ input: "", action: "" }]).map((c) => ({ ...c, id: crypto.randomUUID() })));
  const change = (id: string, part: Partial<Details["controls"][number]>) => setControls(controls.map((c) => (c.id === id ? { ...c, ...part } : c)));
  return (
    <form onChange={() => setSaved(false)} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const text = (name: string) => String(form.get(name));
      void run(() => onSave({
        title: text("title"), tagline: text("tagline"), description: text("description"), category: text("category"), mobile: form.get("mobile") === "on",
        controls: controls.map(({ input, action }) => ({ input, action })),
      })).then(setSaved);
    }}>
      <fieldset disabled={locked} className="space-y-5">
        <Field label="Title" name="title" defaultValue={initial?.title} minLength={2} maxLength={50} required {...(initial ? {} : { hint: "This also becomes the address of your game, which stays the same later" })} />
        <Field label="One line about it" name="tagline" defaultValue={initial?.tagline} minLength={5} maxLength={90} required />
        <label className="block"><span className="font-medium">Description</span>
          <textarea name="description" defaultValue={initial?.description} minLength={20} maxLength={2000} rows={5} required className="field mt-1" />
        </label>
        <label className="block"><span className="font-medium">Category</span>
          <select name="category" defaultValue={initial?.category ?? "arcade"} className="field mt-1 h-11">{CATEGORIES.map((c) => <option key={c} value={c}>{c[0]!.toUpperCase() + c.slice(1)}</option>)}</select>
        </label>
        <div role="group" aria-label="Controls">
          <span className="font-medium">Controls</span>
          <div className="mt-1 space-y-2">
            {controls.map((c, i) => (
              <div key={c.id} className="grid grid-cols-[1fr_1.4fr_40px] gap-2">
                <input aria-label={`Input ${i + 1}`} value={c.input} onChange={(e) => change(c.id, { input: e.target.value })} placeholder="Arrow keys" maxLength={40} required className="field h-10" />
                <input aria-label={`What input ${i + 1} does`} value={c.action} onChange={(e) => change(c.id, { action: e.target.value })} placeholder="Move" maxLength={80} required className="field h-10" />
                <button type="button" aria-label={`Remove control ${i + 1}`} disabled={controls.length === 1} className="grid size-10 place-items-center text-muted hover:text-text" onClick={() => setControls(controls.filter((x) => x.id !== c.id))}><X size={16} strokeWidth={1.75} aria-hidden /></button>
              </div>
            ))}
          </div>
          {controls.length < 8 && <button type="button" className="mt-2 flex h-9 items-center gap-2 text-soft hover:text-text" onClick={() => setControls([...controls, { id: crypto.randomUUID(), input: "", action: "" }])}><Plus size={16} strokeWidth={1.75} aria-hidden />Add a control</button>}
        </div>
        <label className="flex items-center gap-3"><input type="checkbox" name="mobile" defaultChecked={initial?.mobile} className="size-4 accent-sun" />Works on phones with touch</label>
        <Problem>{error?.message}</Problem>
        <div className="flex items-center gap-4"><button className="btn btn-primary" disabled={busy}>{action}</button>{saved && <span role="status" className="text-soft">Saved</span>}</div>
      </fieldset>
    </form>
  );
}
