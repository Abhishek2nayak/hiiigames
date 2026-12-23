"use client";

import { api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import { Check, Circle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { DetailsForm } from "@/components/details-form";
import { Findings } from "@/components/findings";
import { Preview } from "@/components/preview";
import { useMe } from "@/components/shell";
import { GameStats } from "@/components/stats";
import { Status } from "@/components/status";
import { Thumb } from "@/components/thumb";
import { Upload } from "@/components/upload";
import { date, size } from "@/lib/format";
import type { StudioGame, Version } from "@/lib/types";

const TABS = ["Versions", "Store page", "Numbers"] as const;

export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const { data: game, error, reload } = useApi<StudioGame>(`/v1/studio/games/${id}`);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Versions");
  const action = useAction();

  // The check after an upload takes a few seconds, so look again until it is done.
  const checking = game?.versions.some((v) => v.status === "processing");
  useEffect(() => {
    if (!checking) return;
    const timer = setInterval(reload, 1500);
    return () => clearInterval(timer);
  }, [checking, reload]);

  if (error && !game) return <Problem>{error.message}</Problem>;
  if (!game) return null;
  const locked = game.versions.some((v) => v.status === "in_review");
  const post = (path: string, body: unknown = {}) => action.run(async () => { await api(`/v1/studio/games/${id}/${path}`, { body }); await reload(); });
  const submittable = game.versions.find((v) => v.status === "ready");

  const actions = (v: Version) => {
    return (
      <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
        {v.previewOrigin && <Preview title={game.draft.title} origin={v.previewOrigin} />}
        {v.status === "ready" && !locked && <button type="button" className="btn btn-primary h-9 px-3" disabled={action.busy || !game.draft.cover || !me.twoFactorEnabled} onClick={() => post("submit", { versionId: v.id })}>Send for review</button>}
        {v.status === "in_review" && <button type="button" className="btn h-9 px-3" disabled={action.busy} onClick={() => post("withdraw")}>Withdraw</button>}
        {v.status === "approved" && v.id !== game.liveVersionId && game.status !== "suspended" && <button type="button" className="btn h-9 px-3" disabled={action.busy} onClick={() => post("live", { versionId: v.id })}>Go back to this version</button>}
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Thumb cover={game.draft.cover} title={game.draft.title} className="w-20" />
        <div className="min-w-0 flex-1"><h1 className="truncate text-2xl leading-8">{game.draft.title}</h1><Status value={game.status} /></div>
        {game.status === "live" && <button type="button" className="btn" disabled={action.busy} onClick={() => confirm(`Take ${game.draft.title} down? Players will not be able to open it.`) && post("live", { versionId: null })}>Take down</button>}
        {game.status === "unpublished" && game.liveVersionId && <button type="button" className="btn" disabled={action.busy} onClick={() => post("live", { versionId: game.liveVersionId })}>Put it back</button>}
      </div>
      <div role="tablist" className="mt-6 flex gap-6 border-b border-line">
        {TABS.map((name) => <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)} className={`-mb-px h-10 border-b-2 transition-colors ${tab === name ? "border-sun" : "border-transparent text-soft hover:text-text"}`}>{name}</button>)}
      </div>
      <div className="mt-6 empty:hidden"><Problem>{action.error?.message}</Problem></div>

      {tab === "Versions" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6 lg:order-2">
            {submittable && !locked && (
              <section className="panel">
                <h2 className="text-lg">Before review</h2>
                <ul className="mt-3 space-y-2">
                  <Step done>Version {submittable.number} passed the check</Step>
                  <Step done={Boolean(game.draft.cover)}><button type="button" className="underline underline-offset-4" onClick={() => setTab("Store page")}>Cover image</button></Step>
                  <Step done={me.twoFactorEnabled}><Link href="/account" className="underline underline-offset-4">Two-step sign-in</Link></Step>
                </ul>
              </section>
            )}
            <Upload gameId={id} first={!game.versions.length} onDone={reload} />
          </div>
          <div>
            {!game.versions.length && <p className="text-soft">No versions yet. After you upload one, you can play it here before anyone else sees it.</p>}
            <ol className="divide-y divide-line">
              {game.versions.map((v) => (
                <li key={v.id} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <h2 className="text-lg">Version {v.number}</h2>
                    <Status value={v.id === game.liveVersionId && game.status === "live" ? "live" : v.status} />
                    <span className="ml-auto text-sm text-muted tabular-nums">{date(v.createdAt)}{v.fileCount > 0 && `, ${size(v.bytes)} in ${v.fileCount} ${v.fileCount === 1 ? "file" : "files"}`}</span>
                  </div>
                  {v.notes && <p className="mt-1 text-soft">{v.notes}</p>}
                  {v.review && <blockquote className="mt-3 border-l-2 border-sun pl-3 whitespace-pre-line"><span className="block text-sm text-muted">From the reviewer</span>{v.review}</blockquote>}
                  <Findings list={v.findings} />
                  {actions(v)}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {tab === "Store page" && (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div>
            {locked && <p className="mb-5 text-soft">Locked while a version is in review.</p>}
            {game.pendingEdits && !locked && <p className="mb-5 text-soft">Your changes show up on the player site when your next version is approved.</p>}
            <DetailsForm initial={game.draft} action="Save" locked={locked} onSave={async (body) => { await api(`/v1/studio/games/${id}`, { method: "PUT", body }); await reload(); }} />
          </div>
          <CoverForm game={game} locked={locked} onDone={reload} />
        </div>
      )}
      {tab === "Numbers" && <div className="mt-6"><GameStats gameId={id} /></div>}
    </>
  );
}

function Step({ done, children }: { done: boolean; children: ReactNode }) {
  const Icon = done ? Check : Circle;
  return <li className="flex items-center gap-2.5"><Icon size={16} strokeWidth={1.75} aria-label={done ? "Done" : "To do"} className={done ? "text-good" : "text-muted"} /><span>{children}</span></li>;
}

function CoverForm({ game, locked, onDone }: { game: StudioGame; locked: boolean; onDone: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <section>
      <h2 className="font-medium">Cover</h2>
      <Thumb cover={game.draft.cover} title={game.draft.title} className="mt-1 w-full rounded-control" />
      <p className="mt-2 text-sm text-muted">At least 640 by 480 pixels, shown at 4 to 3. Show the real game.</p>
      <label className={`btn mt-3 focus-within:outline-2 focus-within:outline-sun ${locked || busy ? "pointer-events-none opacity-55" : "cursor-pointer"}`}>
        {busy ? "Uploading" : game.draft.cover ? "Replace cover" : "Add cover"}
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={locked || busy} className="sr-only" onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void run(() => api(`/v1/studio/games/${game.id}/cover`, { method: "PUT", body: file })).then(onDone);
        }} />
      </label>
      <div className="mt-3 empty:hidden"><Problem>{error?.message}</Problem></div>
    </section>
  );
}
