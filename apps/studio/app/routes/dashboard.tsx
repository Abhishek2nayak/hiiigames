import { api } from "@hiii/ui/client";
import { DayBars } from "@hiii/ui/day-bars";
import { useMe, Waiting } from "@hiii/ui/desk";
import { Field, Problem } from "@hiii/ui/form";
import { number, percent } from "@hiii/ui/format";
import type { GameStatus, Overview, OverviewGame } from "@hiii/ui/games";
import { useAction, useApi } from "@hiii/ui/hooks";
import { Status } from "@hiii/ui/status";
import { Thumb } from "@hiii/ui/thumb";
import { Pals, Toy } from "@hiii/ui/toys";
import { ArrowRight, ThumbsUp } from "lucide-react";
import { type CSSProperties, useState } from "react";
import { Link } from "react-router";
import { Private } from "@/components/head";
import { Journey } from "@/components/journey";
import { liked } from "@/components/numbers";
import type { Tab } from "@/lib/tabs";

/** The edge of a game says how it is doing. */
const GLOW: Record<GameStatus, string> = { live: "#2fd08f", draft: "#6f7da0", unpublished: "#6f7da0", suspended: "#ff5a4a" };

/** What the developer can do next for this game. null when it is somebody else's turn, or everything is fine. */
function todo(g: OverviewGame): [text: string, tab: Tab] | null {
  if (g.status === "suspended") return null;
  if (g.pageNote) return ["The reviewer wrote about your store page", "store"];
  const status = g.latest?.status;
  if (!status || status === "uploading") return g.status === "draft" ? ["Upload a ZIP", "versions"] : null;
  if (status === "failed") return ["The check found a problem in the ZIP", "versions"];
  if (status === "changes_requested" || status === "rejected") return ["A reviewer answered. Read what they wrote", "versions"];
  if (status === "ready") return g.pageDone && g.cover ? [`Version ${g.latest!.number} is checked. Send it for review`, "overview"] : ["Finish the store page", "store"];
  return null;
}

export default function DashboardPage() {
  const { data, error, reload } = useApi<Overview>("/v1/studio");
  const me = useMe();
  if (error && !data) return <Problem>{error.message}</Problem>;
  if (!data) return <><Private title="Games" /><Waiting /></>;
  if (!data.studio) return data.open ? <CreateStudio done={reload} /> : <AskForAccess />;
  const { games, days, before } = data;
  const plays = days.reduce((all, d) => all + d.plays, 0);
  const tasks = games.flatMap((g) => { const next = todo(g); return next ? [{ g, text: next[0], tab: next[1] }] : []; });
  const change = before.plays ? Math.round(((plays - before.plays) / before.plays) * 100) : null;
  const votes = games.reduce((all, g) => ({ likes: all.likes + g.likes, dislikes: all.dislikes + g.dislikes }), { likes: 0, dislikes: 0 });
  const published = games.some((g) => g.status !== "draft");
  return (
    <>
      <Private title="Games" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="poster studio-title min-w-0 pr-2 break-words">{data.studio.name}</h1>
        <Link to="/games/new" className="btn btn-primary btn-large">New game</Link>
      </div>
      {!games.length && <FirstGame />}

      {(tasks.length > 0 || (games.length > 0 && !me.twoFactorEnabled)) && (
        <section aria-labelledby="next" className="mt-8" style={{ "--tint": "#2b7bff" } as CSSProperties}>
          <div className="frame"><div className="frame-in lit p-5 sm:p-7">
            <h2 id="next" className="poster text-3xl">Your turn</h2>
            <ul className="mt-4 grid gap-2.5">
              {tasks.map(({ g, text, tab }) => (
                <li key={g.id}><Link to={`/games/${g.id}${tab === "overview" ? "" : `?tab=${tab}`}`} className="group flex items-center gap-4 rounded-[15px] bg-black/35 p-2.5 pr-4 transition-colors hover:bg-black/55">
                  <Thumb cover={g.cover} title={g.title} className="w-16 rounded-[10px] text-xl" />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{g.title}</span><span className="text-soft">{text}</span></span>
                  <ArrowRight size={20} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1" />
                </Link></li>
              ))}
              {!me.twoFactorEnabled && games.length > 0 && <li><Link to="/account" className="group flex items-center gap-4 rounded-[15px] bg-black/35 p-2.5 pr-4 transition-colors hover:bg-black/55"><Toy name="shield" className="h-12 w-16 shrink-0" /><span className="min-w-0 flex-1"><span className="block font-semibold">Two-step sign-in</span><span className="text-soft">Turn it on once. A review needs it</span></span><ArrowRight size={20} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1" /></Link></li>}
            </ul>
          </div></div>
        </section>
      )}

      {published && (
        <section aria-labelledby="days" className="panel mt-6 grid gap-8 sm:p-8 lg:grid-cols-[220px_1fr]">
          <div className="grid content-start gap-6 max-lg:grid-cols-2">
            <div><h2 id="days" className="font-sans text-base font-normal text-soft">Plays in 28 days</h2><p className="font-display text-5xl tabular-nums">{number(plays)}</p>
              <p className="text-sm text-muted">{change === null ? `${number(before.plays)} in the 28 days before` : change === 0 ? "The same as the 28 days before" : <><span className={`font-semibold ${change > 0 ? "text-good" : "text-bad"}`}>{number(Math.abs(change))}% {change > 0 ? "more" : "less"}</span> than the 28 days before</>}</p></div>
            <div><p className="text-soft">Liked it</p><p className="font-display text-5xl tabular-nums">{votes.likes + votes.dislikes ? percent(votes.likes, votes.likes + votes.dislikes) : "0"}</p><p className="text-sm text-muted">{number(votes.likes + votes.dislikes)} {votes.likes + votes.dislikes === 1 ? "vote" : "votes"} so far</p></div>
          </div>
          <DayBars title="All your games, per day" unit="Plays" days={days.map((d) => ({ date: d.date, value: d.plays }))} />
        </section>
      )}

      {games.length > 0 && (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {games.map((game, i) => (
            <li key={game.id} className="pop-in" style={{ "--i": i } as CSSProperties}>
              <Link to={`/games/${game.id}`} style={{ "--tint": GLOW[game.status] } as CSSProperties} className="game-tile block">
                <span className="frame block"><span className="frame-in block">
                  <Thumb cover={game.cover} title={game.title} className="w-full rounded-none" />
                  <span className="block px-5 pt-4 pb-5">
                    <span className="poster block truncate pr-1 pb-0.5 text-[28px]">{game.title}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      <Status value={game.status} />
                      {game.latest && game.latest.status !== "approved" && <Status value={game.latest.status} />}
                    </span>
                    <span className="mt-3 flex items-center gap-4 text-sm font-medium text-soft tabular-nums"><span>{number(game.plays)} {game.plays === 1 ? "play" : "plays"}</span>{game.likes + game.dislikes > 0 && <span className="flex items-center gap-1.5"><ThumbsUp size={14} aria-label="Liked by" />{liked(game)}</span>}</span>
                  </span>
                </span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const FirstGame = () => (
  <div className="panel pop-in mt-8 grid max-w-3xl items-center gap-6 sm:grid-cols-[180px_1fr] sm:p-8">
    <Toy name="box" className="toy-bob mx-auto size-40" />
    <div>
      <h2 className="poster text-4xl">Add your first game</h2>
      <p className="mt-2 text-soft">Drop in the ZIP. As soon as it is checked, you can play it here. Nobody else can see it until a person has reviewed it.</p>
      <div className="mt-5 flex flex-wrap gap-2.5"><Link to="/games/new" className="btn btn-primary btn-large">Add a game</Link><Link to="/docs/start" className="btn btn-large">Read how it works</Link></div>
    </div>
  </div>
);

function CreateStudio({ done }: { done: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <div className="mx-auto max-w-xl">
      <Private title="Name your studio" />
      <Journey at={1} />
      <Pals className="mx-auto -mb-3 h-36" />
      <div className="panel pop-in relative sm:p-8">
        <h1 className="poster text-[44px]">Name your studio</h1>
        <p className="mt-3 text-soft">Players see this name under your games. It can be your own name.</p>
        <form className="mt-6 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void run(() => api("/v1/studio", { body: { name: form.get("name"), agree: form.get("agree") === "on" } }).then(done));
        }}>
          <Field label="Studio name" name="name" autoFocus minLength={2} maxLength={40} required />
          <label className="flex gap-3"><input type="checkbox" name="agree" required className="size-6 shrink-0 accent-sun" /><span>I have read the <Link to="/agreement" target="_blank" className="underline underline-offset-4">developer agreement</Link> and I agree to it</span></label>
          <Problem>{error?.message}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Create studio</button>
        </form>
      </div>
    </div>
  );
}

/** Uploads are open to people we know for now. Everybody else can show us their game. */
function AskForAccess() {
  const me = useMe();
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto max-w-xl">
      <Private title="Ask for access" />
      <Pals className="mx-auto -mb-3 h-36" />
      <div className="panel pop-in relative sm:p-8">
        {sent ? <><h1 className="poster text-[44px]">We have it</h1><p className="mt-3 text-soft">A person looks at every request. The answer goes to {me.email}. Until then, the <Link to="/docs" className="font-semibold text-text underline underline-offset-4">docs</Link> show how to get your game ready.</p></> : (
          <>
            <h1 className="poster text-[44px]">Show us your game</h1>
            <p className="mt-3 text-soft">We are opening the Studio to a few developers at a time. Send a link to something you made, and we get back to you by email.</p>
            <form className="mt-6 space-y-4" onSubmit={(event) => {
              event.preventDefault();
              void run(() => api("/v1/studio/request", { body: Object.fromEntries(new FormData(event.currentTarget)) }).then(() => setSent(true)));
            }}>
              <Field label="Link to a game" name="link" type="url" placeholder="https://" maxLength={300} required hint="Your site, itch.io, a video. Anything we can look at" />
              <label className="block"><span className="font-semibold">About you and the game</span><textarea name="about" rows={4} minLength={10} maxLength={1000} required className="field mt-1.5" /></label>
              <Problem>{error?.message}</Problem>
              <button className="btn btn-primary btn-large w-full" disabled={busy}>Ask for access</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
