import { api, type ApiError } from "@hiii/ui/client";
import { Waiting } from "@hiii/ui/desk";
import { Findings } from "@hiii/ui/findings";
import { Problem } from "@hiii/ui/form";
import { date, number, percent, size } from "@hiii/ui/format";
import type { Stats, StudioGame, Version } from "@hiii/ui/games";
import { useAction } from "@hiii/ui/hooks";
import { Preview } from "@hiii/ui/preview";
import { Status } from "@hiii/ui/status";
import { Thumb } from "@hiii/ui/thumb";
import { ExternalLink, RotateCw } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { DetailsForm } from "@/components/details-form";
import { Private } from "@/components/head";
import { liked, Numbers } from "@/components/numbers";
import { Steps } from "@/components/steps";
import { Upload } from "@/components/upload";
import { usePatience } from "@/lib/patience";
import { type Tab, TABS } from "@/lib/tabs";
import type { Route } from "./+types/game";

/** Everything about one game in one answer. The numbers come only the first time, and stay. */
function useGame(id: string) {
  const [state, setState] = useState<{ game?: StudioGame; error?: ApiError }>({});
  const load = useCallback((first: boolean) => api<StudioGame>(`/v1/studio/games/${id}${first ? "?numbers=1" : ""}`)
    .then((game) => setState((old) => ({ game: { ...game, ...(game.stats ? {} : old.game?.stats ? { stats: old.game.stats } : {}) } })), (error: ApiError) => setState((old) => ({ ...old, error }))), [id]);
  useEffect(() => { void load(true); }, [load]);
  return { ...state, reload: useCallback(() => load(false), [load]) };
}

const Review = ({ children }: { children: ReactNode }) => <blockquote className="mt-3 rounded-[14px] bg-sun/15 px-4 py-3 whitespace-pre-line shadow-[inset_0_0_0_1px_rgb(255_194_26/0.4)]"><span className="block text-sm font-semibold text-sun">From the reviewer</span>{children}</blockquote>;

export default function GamePage({ params: { id } }: Route.ComponentProps) {
  const { game, error, reload } = useGame(id);
  const [params, setParams] = useSearchParams();
  const action = useAction();
  const checking = game?.versions.some((v) => v.status === "waiting_for_checks" || v.status === "checking") ?? false;
  const { tired, again } = usePatience(checking, reload);

  if (error && !game) return <Problem>{error.message}</Problem>;
  if (!game) return <><Private title="Game" /><Waiting /></>;

  const tab = (params.get("tab") ?? "overview") in TABS ? ((params.get("tab") ?? "overview") as Tab) : "overview";
  // Only the address changes. Nothing is loaded again.
  const open = (next: Tab) => setParams(next === "overview" ? {} : { tab: next }, { replace: true, preventScrollReset: true });
  const post = (path: string, body: unknown = {}) => action.run(async () => { await api(`/v1/studio/games/${id}/${path}`, { body }); await reload(); });
  const inReview = game.versions.some((v) => v.status === "in_review");
  const locked = inReview || game.pageInReview;
  // A finished game with nothing new to send has no steps left.
  const sendable = game.versions.find((v) => v.status === "ready");
  const steps = !locked && game.status !== "suspended" && (sendable || !game.liveVersionId);
  const live = game.versions.find((v) => v.id === game.liveVersionId);
  const latest = game.versions[0];

  const version = (v: Version) => (
    <li key={v.id} className="panel">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-2xl">Version {v.number}</h2>
        <Status value={v.id === game.liveVersionId && game.status === "live" ? "live" : v.status} />
        <span className="ml-auto text-sm text-muted tabular-nums">{date(v.createdAt)}{v.bytes && v.fileCount ? `, ${size(v.bytes)} in ${v.fileCount} ${v.fileCount === 1 ? "file" : "files"}` : null}</span>
      </div>
      {v.notes && <p className="mt-1 text-soft">{v.notes}</p>}
      {v.review && <Review>{v.review}</Review>}
      {v.status === "waiting_for_checks" && <p className="mt-2 text-soft">We check every ZIP on a computer of our own, one after the other. You can close this page. If it takes more than a few minutes, we email you.</p>}
      <Findings list={v.findings} />
      <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
        {v.previewOrigin && <Preview title={game.draft.title} origin={v.previewOrigin} />}
        {v.status === "in_review" && <button type="button" className="btn btn-small" disabled={action.busy} onClick={() => post("withdraw")}>Withdraw</button>}
        {v.status === "approved" && v.id !== game.liveVersionId && game.status !== "suspended" && <button type="button" className="btn btn-small" disabled={action.busy} onClick={() => post("live", { versionId: v.id })}>Go back to this version</button>}
      </div>
    </li>
  );

  return (
    <>
      <Private title={game.draft.title} />
      <div className="flex flex-wrap items-center gap-4">
        <Thumb cover={game.draft.cover} title={game.draft.title} className="w-28 sm:w-40" />
        <div className="min-w-44 flex-1"><h1 className="mb-2 poster line-clamp-2 pr-1 pb-1 text-4xl break-words sm:text-6xl">{game.draft.title}</h1><Status value={game.status} /></div>
        {game.publicUrl && <a href={game.publicUrl} target="_blank" rel="noreferrer" className="btn">Open on hiiigames<ExternalLink size={16} aria-hidden /></a>}
        {game.status === "live" && <button type="button" className="btn" disabled={action.busy} onClick={() => confirm(`Take ${game.draft.title} down? Players will not be able to open it.`) && post("live", { versionId: null })}>Take down</button>}
        {game.status === "unpublished" && game.liveVersionId && <button type="button" className="btn" disabled={action.busy} onClick={() => post("live", { versionId: game.liveVersionId })}>Put it back</button>}
      </div>
      <div role="tablist" aria-label={game.draft.title} className="scroll-row mt-7 inline-flex max-w-full gap-1 rounded-[18px] bg-[#131624] p-1.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09)]">
        {(Object.entries(TABS) as [Tab, string][]).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => open(key)} className={`h-11 shrink-0 rounded-[13px] px-4 font-semibold transition-colors sm:px-6 ${tab === key ? "bg-white text-ink" : "text-soft hover:bg-white/10 hover:text-white"}`}>{label}</button>)}
      </div>
      {steps && tab !== "numbers" && <Steps small={tab !== "overview"} game={game} version={sendable} busy={action.busy} onOpen={open} onSend={(v) => post("submit", { versionId: v.id })} />}
      {inReview && <p className="pop-in mt-6 rounded-[18px] bg-sun px-5 py-4 font-medium text-ink">A person is going to play it. We email you as soon as there is an answer.</p>}
      {game.pageInReview && (
        <div className="pop-in mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-sun px-5 py-4 font-medium text-ink">
          <p>A person is reading your new store page. Players see the old one until then.</p>
          <button type="button" className="font-bold underline underline-offset-4" disabled={action.busy} onClick={() => post("withdraw")}>Withdraw</button>
        </div>
      )}
      {tired && <div className="panel mt-6 flex flex-wrap items-center justify-between gap-3"><p>This takes longer than usual. We email you if it needs your help, so you can close the page.</p><button type="button" className="btn btn-small" onClick={again}><RotateCw size={16} aria-hidden />Look again</button></div>}
      <div className="mt-6 empty:hidden"><Problem>{action.error?.message}</Problem></div>

      {tab === "overview" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-4">
            {game.pageNote && <section className="panel"><h2 className="text-2xl">Your store page needs a change</h2><Review>{game.pageNote}</Review><button type="button" className="btn btn-small mt-3" onClick={() => open("store")}>Open the store page</button></section>}
            {latest ? <ul>{version(latest)}</ul> : (
              <section className="panel"><h2 className="text-2xl">No version yet</h2><p className="mt-1 text-soft">Upload a ZIP. Once it is checked, you can play it here before anyone else sees it.</p><button type="button" className="btn mt-4" onClick={() => open("versions")}>Upload a ZIP</button></section>
            )}
            {game.liveVersionId && game.stats && <Glance game={game} stats={game.stats} onMore={() => open("numbers")} />}
          </div>
          <dl className="panel grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-1">
            {([
              ["Live version", live && game.status === "live" ? `Version ${live.number}` : "None"], ["All plays", number(game.plays)], ["Liked it", liked(game)],
              ["Store page", game.pageInReview ? "In review" : game.pendingEdits ? "Changed, not sent" : game.liveVersionId ? "Up to date" : "Goes along with your first version"],
              ["Two-step sign-in", game.twoStep ? "On" : "Off"],
            ] as const).map(([name, value]) => <div key={name}><dt className="text-soft">{name}</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd></div>)}
          </dl>
        </div>
      )}

      {tab === "versions" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="lg:order-2"><Upload gameId={id} first={!game.versions.length} onDone={reload} /></div>
          {game.versions.length ? <ol className="space-y-4">{game.versions.map(version)}</ol> : <p className="panel text-soft">No versions yet. After you upload one, you can play it here before anyone else sees it.</p>}
        </div>
      )}

      {tab === "store" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="panel">
            {locked && <p className="mb-5 text-soft">Locked while it is in review.</p>}
            {game.pageNote && <div className="mb-5"><Review>{game.pageNote}</Review></div>}
            <DetailsForm initial={game.draft} action="Save" locked={locked} onSave={async (body) => { await api(`/v1/studio/games/${id}`, { method: "PUT", body }); await reload(); }} />
            {game.pendingEdits && !locked && game.status === "live" && (
              <div className="mt-6 rounded-[16px] bg-black/30 p-4">
                <p className="font-semibold">Players still see the old store page</p>
                <p className="mt-1 text-soft">Send the changes now, or let them go along with your next version.</p>
                <button type="button" className="btn btn-small mt-3" disabled={action.busy || !game.twoStep} onClick={() => post("page")}>Send only the store page</button>
              </div>
            )}
          </div>
          <CoverForm game={game} locked={locked} onDone={reload} />
        </div>
      )}
      {tab === "numbers" && <div className="panel mt-6 sm:p-8">{game.stats && <Numbers game={game} stats={game.stats} />}</div>}
    </>
  );
}

/** The last 28 days in one look. */
function Glance({ game, stats, onMore }: { game: StudioGame; stats: Stats; onMore: () => void }) {
  const top = Math.max(1, ...stats.days.map((d) => d.plays));
  return (
    <section className="panel">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div><h2 className="font-sans text-base font-normal text-soft">Plays in 28 days</h2><p className="font-display text-4xl tabular-nums">{number(stats.total.plays)}</p></div>
        <div><p className="text-soft">Got past loading</p><p className="font-display text-4xl tabular-nums">{percent(stats.total.loaded, stats.total.plays)}</p></div>
        <button type="button" className="btn btn-small ml-auto" onClick={onMore}>All numbers</button>
      </div>
      <div aria-hidden className="mt-5 flex h-20 items-end gap-1">{stats.days.map((d) => <span key={d.date} className="flex-1 rounded-t-[3px] bg-sun" style={{ height: `${Math.max(3, (d.plays / top) * 100)}%`, opacity: d.plays ? 1 : 0.2 }} />)}</div>
      <p className="sr-only">{game.draft.title} per day: see Numbers</p>
    </section>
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
