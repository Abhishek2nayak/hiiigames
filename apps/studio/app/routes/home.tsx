import { api } from "@hiii/ui/client";
import { Field, Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import { Pals, Toy } from "@hiii/ui/toys";
import { Link } from "react-router";
import { Journey } from "@/components/journey";
import { Status } from "@/components/status";
import { Thumb } from "@/components/thumb";
import { number } from "@/lib/format";
import type { GameStatus, Overview } from "@/lib/types";

/** The edge of a game says how it is doing. */
const GLOW: Record<GameStatus, string> = { live: "#2fd08f", draft: "#6f7da0", unpublished: "#6f7da0", suspended: "#ff5a4a" };

export default function GamesPage() {
  const { data, error, reload } = useApi<Overview>("/v1/studio");
  if (error) return <Problem>{error.message}</Problem>;
  if (!data) return null;
  if (!data.studio) return <CreateStudio done={reload} />;
  return (
    <>
      <title>Games | hiiigames Studio</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="poster studio-title min-w-0 break-words">{data.studio.name}</h1>
        <Link to="/games/new" className="btn btn-primary btn-large">New game</Link>
      </div>
      {data.games.length ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.games.map((game, i) => (
            <li key={game.id} className="pop-in" style={{ "--i": i } as React.CSSProperties}>
              <Link to={`/games/${game.id}`} style={{ "--tint": GLOW[game.status] } as React.CSSProperties} className="game-tile block">
                <span className="frame block"><span className="frame-in block">
                <Thumb cover={game.cover} title={game.title} className="w-full rounded-none" />
                <span className="block px-5 pt-4 pb-5">
                  <span className="poster block truncate pr-1 pb-0.5 text-[28px]">{game.title}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <Status value={game.status} />
                    {game.latest && game.latest.status !== "approved" && <Status value={game.latest.status} />}
                    <span className="ml-auto text-sm font-medium tabular-nums">{number(game.plays)} {game.plays === 1 ? "play" : "plays"}</span>
                  </span>
                </span>
                </span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel pop-in mt-8 grid max-w-3xl items-center gap-6 sm:grid-cols-[180px_1fr] sm:p-8">
          <Toy name="box" className="toy-bob mx-auto size-40" />
          <div>
            <h2 className="poster text-4xl">Add your first game</h2>
            <p className="mt-2 text-soft">Drop in the ZIP. As soon as it is checked, you can play it here. Nobody else can see it until a person has reviewed it.</p>
            <Link to="/games/new" className="btn btn-primary btn-large mt-5">Add a game</Link>
          </div>
        </div>
      )}
    </>
  );
}

function CreateStudio({ done }: { done: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <div className="mx-auto max-w-xl">
      <title>Name your studio | hiiigames Studio</title>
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
