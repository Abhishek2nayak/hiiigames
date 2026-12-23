"use client";

import { api } from "@hiii/ui/client";
import { Field, Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import Link from "next/link";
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl leading-8">{data.studio.name}</h1>
        <Link href="/games/new" className="btn btn-primary">New game</Link>
      </div>
      {data.games.length ? (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {data.games.map((game) => (
            <li key={game.id}>
              <Link href={`/games/${game.id}`} className="grid grid-cols-[64px_1fr_auto] items-center gap-4 py-3 transition-colors hover:bg-card sm:grid-cols-[64px_1fr_9rem_10rem_7rem]">
                <Thumb cover={game.cover} title={game.title} className="w-16" />
                <span className="truncate font-medium">{game.title}</span>
                <Status value={game.status} />
                <span className="hidden sm:block">{game.latest && game.latest.status !== "approved" && <><span className="mb-0.5 block text-sm text-muted">Version {game.latest.number}</span><Status value={game.latest.status} /></>}</span>
                <span className="hidden text-right tabular-nums sm:block">{number(game.plays)} <span className="text-muted">{game.plays === 1 ? "play" : "plays"}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel mt-6 max-w-xl">
          <h2 className="text-lg">Add your first game</h2>
          <p className="mt-1 text-soft">Start with its title and description. You can upload the ZIP right after, and only you can see it until it is approved.</p>
          <Link href="/games/new" className="btn mt-4">Add a game</Link>
        </div>
      )}
    </>
  );
}

function CreateStudio({ done }: { done: () => void }) {
  const { busy, error, run } = useAction();
  return (
    <div className="max-w-md">
      <h1 className="text-2xl leading-8">Name your studio</h1>
      <p className="mt-1 text-soft">Players see this name under your games. It can be your own name.</p>
      <form className="mt-6 space-y-4" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void run(() => api("/v1/studio", { body: { name: form.get("name"), agree: form.get("agree") === "on" } }).then(done));
      }}>
        <Field label="Studio name" name="name" minLength={2} maxLength={40} required />
        <label className="flex gap-3"><input type="checkbox" name="agree" required className="mt-1 size-4 accent-sun" /><span>I have read the <Link href="/agreement" target="_blank" className="underline underline-offset-4">developer agreement</Link> and I agree to it</span></label>
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary" disabled={busy}>Create studio</button>
      </form>
    </div>
  );
}
