import { api, getUser } from "@hiii/ui/client";
import { useAction } from "@hiii/ui/hooks";
import { GamePlayer } from "@hiii/ui/player";
import { Check, Flag, Heart, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { addRecent } from "@/lib/recent";
import type { Game } from "@/lib/types";
import { GUEST_MODE } from "@/lib/features";

type Mine = { favourite: boolean; rating: number; save: Record<string, unknown> | null };
/** Each report is a request and a write, so they are rare. Leaving the page and rating also send one. */
const REPORT_MS = 120_000;

/** Counts visible play time. Returns the handlers the player needs. */
function usePlaySession(gameId: string) {
  const session = useRef<{ id: Promise<string | null>; seconds: number; since: number | null }>(null);
  const send = useRef(async () => {
    const s = session.current;
    if (!s?.since) return;
    const now = Date.now();
    s.seconds += (now - s.since) / 1000;
    s.since = document.hidden ? null : now;
    // Statistics only, so a failed report never disturbs the player.
    await s.id.then((id) => id && api(`/v1/plays/${id}`, { body: { seconds: Math.round(s.seconds) }, keepalive: true })).catch(() => {});
  });
  useEffect(() => {
    const report = () => void send.current();
    const onVisibility = () => {
      if (document.hidden) report();
      else if (session.current && session.current.seconds > 0) session.current.since = Date.now();
    };
    const timer = setInterval(report, REPORT_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      report();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  return {
    report: () => send.current(),
    start() {
      const id = api<{ id: string }>("/v1/plays", { body: { gameId, mobile: matchMedia("(pointer: coarse)").matches } }).then((r) => r.id, () => null);
      session.current = { id, seconds: 0, since: null };
    },
    ready(loadMs: number) {
      const s = session.current;
      if (!s) return;
      s.since = Date.now();
      void s.id.then((id) => id && api(`/v1/plays/${id}`, { body: { seconds: 0, loadMs: Math.min(loadMs, 120_000) } })).catch(() => {});
    },
  };
}

/** Cloud saves: loaded once, written two seconds after the last change and when the page is left. */
function useCloudSaves(gameId: string, mine: () => Promise<Mine | null>) {
  const pending = useRef<Record<string, unknown> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flush = useRef(() => {});
  flush.current = () => {
    clearTimeout(timer.current);
    if (!pending.current) return;
    const data = pending.current;
    pending.current = null;
    api(`/v1/me/games/${gameId}/save`, { method: "PUT", body: { data }, keepalive: JSON.stringify(data).length < 60_000 }).catch(() => {
      // Kept for the next attempt, unless something newer is already waiting.
      pending.current ??= data;
    });
  };
  useEffect(() => {
    const onHide = () => document.hidden && flush.current();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      flush.current();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return useMemo(() => ({
    async load() {
      const state = await mine();
      if (!state) throw new Error("Guest"); // The game then keeps its saves on this device.
      return state.save;
    },
    store(data: Record<string, unknown>) {
      pending.current = data;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => flush.current(), 2000);
    },
  }), [mine]);
}

export function PlayArea({ game, origin, poster }: { game: Game; origin: string; poster: ReactNode }) {
  if (GUEST_MODE) return <><GamePlayer title={game.title} origin={origin} poster={poster}
    className="h-[min(76svh,46rem)] min-h-80 border-[6px] border-card shadow-[0_6px_0_rgb(16_34_90/0.14)] max-sm:h-[70svh] sm:w-full"
    onStart={() => addRecent(game.slug)} />
    <div className="panel mt-4"><h1 className="text-3xl sm:text-4xl">{game.title}</h1><p className="mt-1 text-soft">by <Link to={`/studio/${game.studio.slug}`} className="underline">{game.studio.name}</Link> · Saves stay in this browser.</p></div></>;
  return <AccountPlayArea game={game} origin={origin} poster={poster} />;
}

function AccountPlayArea({ game, origin, poster }: { game: Game; origin: string; poster: ReactNode }) {
  const navigate = useNavigate();
  const [mine, setMine] = useState<Mine | null>(null);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const act = useAction();
  const session = usePlaySession(game.id);

  const promise = useRef<Promise<Mine | null>>(null);
  const loadMine = useMemo(() => () => (promise.current ??= getUser()
    .then((user) => (user ? api<Mine>(`/v1/me/games/${game.id}`) : null))
    .catch((error) => {
      promise.current = null; // The next press tries again.
      throw error;
    })), [game.id]);
  useEffect(() => { loadMine().then(setMine, () => {}); }, [loadMine]);
  const saves = useCloudSaves(game.id, loadMine);

  /** Waits for the account to load first, so a quick press is never mistaken for a guest's. */
  const withAccount = (action: (now: Mine) => Promise<Partial<Mine>>) => {
    void act.run(async () => {
      const now = mine ?? (await loadMine());
      if (!now) return navigate(`/signin?next=/game/${game.slug}`);
      setMine({ ...now, ...(await action(now)) });
    });
  };
  const rate = (value: 1 | -1) => withAccount(async (now) => {
    const rating = now.rating === value ? 0 : value;
    // The API only takes votes from people who really played, so it has to know the time until now.
    await session.report();
    await api(`/v1/me/games/${game.id}/rating`, { method: "PUT", body: { value: rating } });
    return { rating };
  });
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: game.title, url: location.href });
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The player closed the share sheet.
    }
  };
  const icon = { size: 22, strokeWidth: 2.25, "aria-hidden": true } as const;
  const tool = "press flex h-12 min-w-12 items-center justify-center gap-2 rounded-control px-3 font-semibold hover:bg-raised aria-pressed:bg-ink aria-pressed:text-sun";

  return (
    <>
      <GamePlayer
        title={game.title} origin={origin} poster={poster} saves={saves}
        className="h-[min(76svh,46rem)] min-h-80 border-[6px] border-card shadow-[0_6px_0_rgb(16_34_90/0.14)] max-sm:h-[70svh] sm:w-full"
        onStart={() => { addRecent(game.slug); session.start(); }}
        onReady={session.ready}
      />
      <div className="panel mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3.5 sm:py-4">
        <div>
          <h1 className="text-3xl leading-tight sm:text-4xl">{game.title}</h1>
          <p className="text-soft">by <Link className="hover:text-text hover:underline" to={`/studio/${game.studio.slug}`}>{game.studio.name}</Link></p>
        </div>
        <div className="-mx-2 flex flex-wrap items-center gap-1">
          <button type="button" className={tool} aria-pressed={mine?.rating === 1} aria-label="Like" onClick={() => rate(1)}><ThumbsUp {...icon} />{game.rating !== null && <span className="tabular-nums">{game.rating}%</span>}</button>
          <button type="button" className={tool} aria-pressed={mine?.rating === -1} aria-label="Dislike" onClick={() => rate(-1)}><ThumbsDown {...icon} /></button>
          <button type="button" className={tool} aria-pressed={Boolean(mine?.favourite)} aria-label="Favourite" onClick={() => withAccount(async (now) => {
            const favourite = !now.favourite;
            await api(`/v1/me/games/${game.id}/favourite`, { method: "PUT", body: { on: favourite } });
            return { favourite };
          })}><Heart {...icon} fill={mine?.favourite ? "currentColor" : "none"} /></button>
          <button type="button" className={tool} aria-label="Share" onClick={share}>{copied ? <><Check {...icon} />Link copied</> : <Share2 {...icon} />}</button>
          <button type="button" className={tool} aria-label="Report a problem" onClick={() => dialog.current?.showModal()}><Flag {...icon} /></button>
        </div>
      </div>
      {act.error && <p role="alert" className="mt-3 rounded-control bg-card px-4 py-3 font-medium text-bad">{act.error.message}</p>}
      <ReportDialog dialog={dialog} game={game} />
    </>
  );
}

function ReportDialog({ dialog, game }: { dialog: React.RefObject<HTMLDialogElement | null>; game: Game }) {
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <dialog ref={dialog} aria-labelledby="report-title" className="m-auto w-[min(26rem,calc(100vw-2rem))] pop-in rounded-card bg-card p-6 text-text backdrop:bg-ink/60">
      <h2 id="report-title" className="text-2xl">{sent ? "Report sent" : `Report ${game.title}`}</h2>
      {sent ? <p className="mt-2 text-soft">Thank you. A person on our team will look at it.</p> : (
        <form id="report" className="mt-4 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const body = Object.fromEntries(new FormData(event.currentTarget));
          void run(() => api(`/v1/games/${game.id}/report`, { body }).then(() => setSent(true)));
        }}>
          <label className="block"><span className="font-medium">What is wrong</span>
            <select name="reason" className="field mt-1 h-12">
              <option value="broken">It does not work</option><option value="inappropriate">It shows something inappropriate</option>
              <option value="copyright">It copies someone else's work</option><option value="privacy">It asks for personal information</option><option value="other">Something else</option>
            </select>
          </label>
          <p className="text-sm text-soft">Is it your own work that was copied? Send a <Link to={`/copyright?game=${game.slug}`} className="font-semibold text-text underline underline-offset-4">copyright claim</Link> instead, so we can write back.</p>
          <label className="block"><span className="font-medium">Details</span><textarea name="details" rows={3} maxLength={1000} className="field mt-1" /></label>
          {error && <p role="alert" className="text-bad">{error.message}</p>}
        </form>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn" onClick={() => dialog.current?.close()}>Close</button>
        {!sent && <button form="report" className="btn btn-primary" disabled={busy}>Send report</button>}
      </div>
    </dialog>
  );
}
