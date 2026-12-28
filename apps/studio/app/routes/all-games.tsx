import { api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import { Link, useSearchParams } from "react-router";
import { useMe } from "@/components/shell";
import { Status } from "@/components/status";
import { TeamProblem } from "@/components/team-problem";
import { Thumb } from "@/components/thumb";
import { number, time } from "@/lib/format";
import { useSettings } from "@/lib/settings";
import type { TeamGame, VersionStatus } from "@/lib/types";

const latest = (...list: VersionStatus[]) => (g: TeamGame) => g.version !== null && list.includes(g.version.status);
/** A live game can also have a new version on its way, so it can be in two of these. */
const SHOW: Record<string, [label: string, test: (game: TeamGame) => boolean]> = {
  all: ["All", () => true],
  checks: ["Being checked", latest("waiting_for_checks", "checking")],
  developer: ["With the developer", (g) => !g.version || latest("uploading", "failed", "ready", "changes_requested", "rejected")(g)],
  review: ["Waiting for review", latest("in_review")],
  live: ["Live", (g) => g.status === "live"],
  offline: ["Switched off", (g) => g.status === "suspended" || g.status === "unpublished"],
};
/** What has to happen next, and who does it. */
const NEXT: Record<VersionStatus, string> = {
  uploading: "The upload is not finished", waiting_for_checks: "Waits for the computer that checks uploads", checking: "The files are being checked", failed: "The developer has to fix the ZIP",
  ready: "The developer has not sent it for review yet", in_review: "Somebody of the team has to play it and decide", changes_requested: "The developer has to change something", rejected: "It was not accepted", approved: "Nothing left to do",
};

const next = (g: TeamGame) => {
  if (!g.version) return "The developer has not uploaded a ZIP yet";
  if (g.version.status === "approved" && g.status !== "live") return g.status === "suspended" ? "Switched off by the team" : "Taken offline by the developer";
  return NEXT[g.version.status];
};

export default function AllGamesPage() {
  const { data, error, reload } = useApi<{ games: TeamGame[] }>("/v1/admin/games");
  const { busy, error: failed, run } = useAction();
  const [params, setParams] = useSearchParams();
  const canDecide = useMe().role !== "viewer";
  const { siteOrigin } = useSettings();
  if (error) return <TeamProblem error={error} />;
  if (!data) return null;
  const chosen = SHOW[params.get("show") ?? ""] ? params.get("show")! : "all";
  const list = data.games.filter(SHOW[chosen]![1]);
  const act = (game: TeamGame, action: string) => run(async () => { await api(`/v1/admin/games/${game.id}`, { body: { action } }); await reload(); });

  return (
    <>
      <title>All games | hiiigames Studio</title>
      <h1 className="poster studio-title">All games</h1>
      <div className="mt-4 empty:hidden"><Problem>{failed?.message}</Problem></div>
      <div role="group" aria-label="Which games" className="mt-6 flex flex-wrap gap-2">
        {Object.entries(SHOW).map(([key, [label, test]]) => (
          <button key={key} type="button" aria-pressed={chosen === key} onClick={() => setParams(key === "all" ? {} : { show: key }, { replace: true, preventScrollReset: true })} className={`btn btn-small ${chosen === key ? "btn-primary" : ""}`}>
            {label} <span className="tabular-nums opacity-70">{data.games.filter(test).length}</span>
          </button>
        ))}
      </div>
      {!list.length && <p className="mt-8 text-soft">{data.games.length ? "No game is here right now." : "Nobody has added a game yet."}</p>}
      <ul className="panel mt-6 divide-y divide-line empty:hidden">
        {list.map((g) => (
          <li key={g.id} className="grid gap-x-6 gap-y-3 py-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="flex min-w-0 gap-4">
              <Thumb cover={g.cover} title={g.title} className="w-24 shrink-0 self-start" />
              <div className="min-w-0">
                <h2 className="truncate text-xl">{g.title}</h2>
                <p className="text-soft">{g.studio}, {number(g.plays)} {g.plays === 1 ? "play" : "plays"}{g.reports > 0 && <span className="font-semibold text-bad">, {g.reports} open {g.reports === 1 ? "report" : "reports"}</span>}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2">
                  <Status value={g.status} />
                  {g.version && !(g.version.status === "approved" && g.status === "live") && <><Status value={g.version.status} /><span className="text-sm text-muted">version {g.version.number}</span></>}
                </p>
                <p className="mt-2 text-sm text-muted">{next(g)}, <span className="tabular-nums">{time(g.version?.submittedAt ?? g.version?.createdAt ?? g.createdAt)}</span></p>
                {g.problem && <p className="mt-1 text-sm break-words text-bad">{g.problem}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {canDecide && g.version?.status === "in_review" && <Link to="/review" className="btn btn-small btn-primary">Review it</Link>}
              {g.status === "live" && <a href={`${siteOrigin}/game/${g.slug}`} className="btn btn-small">Open</a>}
              {canDecide && g.status === "live" && <button type="button" className="btn btn-small" aria-pressed={g.featured} disabled={busy} onClick={() => act(g, g.featured ? "unfeature" : "feature")}>{g.featured ? "Unfeature" : "Feature"}</button>}
              {canDecide && (g.status === "suspended"
                ? <button type="button" className="btn btn-small" disabled={busy} onClick={() => act(g, "restore")}>Restore</button>
                : <button type="button" className="btn btn-small text-bad" disabled={busy} onClick={() => confirm(`Suspend ${g.title}? It goes offline at once.`) && act(g, "suspend")}>Suspend</button>)}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
