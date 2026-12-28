import { api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import { useEffect, useState } from "react";
import { DetailsForm } from "@/components/details-form";
import { Findings } from "@/components/findings";
import { Preview } from "@/components/preview";
import { useMe } from "@/components/shell";
import { GameStats } from "@/components/stats";
import { Steps } from "@/components/steps";
import { Status } from "@/components/status";
import { Thumb } from "@/components/thumb";
import { Upload } from "@/components/upload";
import { date, size } from "@/lib/format";
import type { StudioGame, Version } from "@/lib/types";
import type { Route } from "./+types/game";

const TABS = ["Versions", "Store page", "Numbers"] as const;

export default function GamePage({ params: { id } }: Route.ComponentProps) {
  const me = useMe();
  const { data: game, error, reload } = useApi<StudioGame>(`/v1/studio/games/${id}`);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Versions");
  const action = useAction();

  // One computer checks all uploads, so it can take a while. Look often at first, then less, and not while nobody sees the page.
  const checking = game?.versions.some((v) => v.status === "waiting_for_checks" || v.status === "checking");
  useEffect(() => {
    if (!checking) return;
    let wait = 2000;
    let timer = 0;
    const later = () => {
      timer = window.setTimeout(() => { if (!document.hidden) void reload(); later(); }, wait);
      wait = Math.min(wait * 1.3, 30_000);
    };
    const back = () => { if (!document.hidden) void reload(); };
    later();
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", back); };
  }, [checking, reload]);

  if (error && !game) return <Problem>{error.message}</Problem>;
  if (!game) return null;
  const locked = game.versions.some((v) => v.status === "in_review");
  const post = (path: string, body: unknown = {}) => action.run(async () => { await api(`/v1/studio/games/${id}/${path}`, { body }); await reload(); });
  // A finished game with nothing new to send has no steps left.
  const sendable = game.versions.find((v) => v.status === "ready");
  const steps = !locked && game.status !== "suspended" && (sendable || !game.liveVersionId);

  const actions = (v: Version) => {
    return (
      <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
        {v.previewOrigin && <Preview title={game.draft.title} origin={v.previewOrigin} />}
        {v.status === "in_review" && <button type="button" className="btn btn-small" disabled={action.busy} onClick={() => post("withdraw")}>Withdraw</button>}
        {v.status === "approved" && v.id !== game.liveVersionId && game.status !== "suspended" && <button type="button" className="btn btn-small" disabled={action.busy} onClick={() => post("live", { versionId: v.id })}>Go back to this version</button>}
      </div>
    );
  };

  return (
    <>
      <title>{`${game.draft.title} | hiiigames Studio`}</title>
      <div className="flex flex-wrap items-center gap-4">
        <Thumb cover={game.draft.cover} title={game.draft.title} className="w-28 sm:w-40" />
        <div className="min-w-44 flex-1"><h1 className="mb-2 poster line-clamp-2 pr-1 pb-1 text-4xl break-words sm:text-6xl">{game.draft.title}</h1><Status value={game.status} /></div>
        {game.status === "live" && <button type="button" className="btn" disabled={action.busy} onClick={() => confirm(`Take ${game.draft.title} down? Players will not be able to open it.`) && post("live", { versionId: null })}>Take down</button>}
        {game.status === "unpublished" && game.liveVersionId && <button type="button" className="btn" disabled={action.busy} onClick={() => post("live", { versionId: game.liveVersionId })}>Put it back</button>}
      </div>
      {steps && <Steps game={game} twoStep={me.twoFactorEnabled} version={sendable} busy={action.busy} onOpen={(next) => { setTab(next); requestAnimationFrame(() => document.getElementById("work")?.scrollIntoView({ behavior: "smooth" })); }} onSend={(v) => post("submit", { versionId: v.id })} />}
      {locked && <p className="pop-in mt-6 rounded-[18px] bg-sun px-5 text-ink py-4 font-medium">A person is going to play it. We email you as soon as there is an answer.</p>}
      <div id="work" role="tablist" className="mt-8 inline-flex max-w-full scroll-mt-32 gap-1 rounded-[18px] bg-[#131624] p-1.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09)] md:scroll-mt-6">
        {TABS.map((name) => <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)} className={`h-11 rounded-[13px] px-4 font-semibold transition-colors sm:px-6 ${tab === name ? "bg-white text-ink" : "text-soft hover:bg-white/10 hover:text-white"}`}>{name}</button>)}
      </div>
      <div className="mt-6 empty:hidden"><Problem>{action.error?.message}</Problem></div>

      {tab === "Versions" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="lg:order-2">
            <Upload gameId={id} first={!game.versions.length} onDone={reload} />
          </div>
          <div>
            {!game.versions.length && <p className="panel text-soft">No versions yet. After you upload one, you can play it here before anyone else sees it.</p>}
            <ol className="space-y-4">
              {game.versions.map((v) => (
                <li key={v.id} className="panel pop-in">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <h2 className="text-2xl">Version {v.number}</h2>
                    <Status value={v.id === game.liveVersionId && game.status === "live" ? "live" : v.status} />
                    <span className="ml-auto text-sm text-muted tabular-nums">{date(v.createdAt)}{v.bytes && v.fileCount ? `, ${size(v.bytes)} in ${v.fileCount} ${v.fileCount === 1 ? "file" : "files"}` : null}</span>
                  </div>
                  {v.notes && <p className="mt-1 text-soft">{v.notes}</p>}
                  {v.review && <blockquote className="mt-3 rounded-[14px] bg-sun/15 px-4 shadow-[inset_0_0_0_1px_rgb(255_194_26/0.4)] py-3 whitespace-pre-line"><span className="block text-sm font-semibold text-sun">From the reviewer</span>{v.review}</blockquote>}
                  {v.status === "waiting_for_checks" && <p className="mt-2 text-soft">We check every ZIP on a computer of our own, one after the other. You can close this page. If it takes more than a few minutes, we email you.</p>}
                  <Findings list={v.findings} />
                  {actions(v)}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {tab === "Store page" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="panel">
            {locked && <p className="mb-5 text-soft">Locked while a version is in review.</p>}
            {game.pendingEdits && !locked && <p className="mb-5 text-soft">Your changes show up on the player site when your next version is approved.</p>}
            <DetailsForm initial={game.draft} action="Save" locked={locked} onSave={async (body) => { await api(`/v1/studio/games/${id}`, { method: "PUT", body }); await reload(); }} />
          </div>
          <CoverForm game={game} locked={locked} onDone={reload} />
        </div>
      )}
      {tab === "Numbers" && <div className="panel mt-6"><GameStats gameId={id} /></div>}
    </>
  );
}

function CoverForm({ game, locked, onDone }: { game: StudioGame; locked: boolean; onDone: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <section className="panel">
      <h2 className="text-2xl">Cover</h2>
      <Thumb cover={game.draft.cover} title={game.draft.title} className="mt-3 w-full" />
      <p className="mt-2 text-sm text-muted">At least 640 by 480 pixels, shown at 4 to 3. Show the real game.</p>
      <label className={`btn mt-3 focus-within:outline-3 focus-within:outline-royal ${locked || busy ? "pointer-events-none opacity-55" : "cursor-pointer"}`}>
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
