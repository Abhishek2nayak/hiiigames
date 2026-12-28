import { api } from "@hiii/ui/client";
import { Field, Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import { Pals, Toy } from "@hiii/ui/toys";
import { Link } from "react-router";
import { Status } from "@/components/status";
import { Thumb } from "@/components/thumb";
import { number } from "@/lib/format";
import type { Overview } from "@/lib/types";

export default function GamesPage() {
  const { data, error, reload } = useApi<Overview>("/v1/studio");
  if (error) return <Problem>{error.message}</Problem>;
  if (!data) return null;
  if (!data.studio) return <CreateStudio done={reload} />;
  return (
    <>
      <title>Games | hiiigames Studio</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl">{data.studio.name}</h1>
        <Link to="/games/new" className="btn btn-primary">New game</Link>
      </div>
      {data.games.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.games.map((game, i) => (
            <li key={game.id} className="pop-in" style={{ "--i": i } as React.CSSProperties}>
              <Link to={`/games/${game.id}`} className="block rounded-[26px] bg-card p-2 shadow-[0_6px_0_rgb(16_34_90/0.1)] transition-transform duration-200 hover:-translate-y-1 active:translate-y-0.5">
                <Thumb cover={game.cover} title={game.title} className="w-full rounded-[20px]" />
                <span className="block px-2.5 pt-3 pb-2">
                  <span className="block truncate font-display text-xl">{game.title}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <Status value={game.status} />
                    {game.latest && game.latest.status !== "approved" && <Status value={game.latest.status} />}
                    <span className="ml-auto text-sm font-medium tabular-nums">{number(game.plays)} {game.plays === 1 ? "play" : "plays"}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel pop-in mt-6 grid max-w-3xl items-center gap-6 sm:grid-cols-[180px_1fr] sm:p-8">
          <Toy name="box" className="toy-bob mx-auto size-40" />
          <div>
            <h2 className="text-3xl">Add your first game</h2>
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
    <div className="mx-auto max-w-lg">
      <Pals className="mx-auto -mb-3 h-36" />
      <div className="panel pop-in relative sm:p-8">
      <h1 className="text-3xl">Name your studio</h1>
      <p className="mt-1 text-soft">Players see this name under your games. It can be your own name.</p>
      <form className="mt-6 space-y-4" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void run(() => api("/v1/studio", { body: { name: form.get("name"), agree: form.get("agree") === "on" } }).then(done));
      }}>
        <Field label="Studio name" name="name" minLength={2} maxLength={40} required />
        <label className="flex gap-3"><input type="checkbox" name="agree" required className="size-6 shrink-0 accent-royal" /><span>I have read the <Link to="/agreement" target="_blank" className="underline underline-offset-4">developer agreement</Link> and I agree to it</span></label>
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary btn-large w-full" disabled={busy}>Create studio</button>
      </form>
      </div>
    </div>
  );
}
