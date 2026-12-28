import { api, getUser } from "@hiii/ui/client";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { readRecent } from "@/lib/recent";
import type { Game } from "@/lib/types";
import { Band } from "./band";
import { GameGrid } from "./game-card";
import { Picture } from "./picture";

type Data = { favourites: Game[] | null; recent: Game[] };

async function load(): Promise<Data> {
  if (await getUser()) return api<Data>("/v1/me/library");
  const slugs = readRecent();
  const { games } = slugs.length ? await api<{ games: Game[] }>(`/v1/games?slugs=${slugs.join(",")}`) : { games: [] };
  return { favourites: null, recent: slugs.flatMap((s) => games.find((g) => g.slug === s) ?? []) };
}

export function LibraryView() {
  const [data, setData] = useState<Data>();
  const [failed, setFailed] = useState(false);
  useEffect(() => { load().then(setData, () => setFailed(true)); }, []);
  return (
    <>
      <Band title="Library" color="#ff9dbf" art={<Picture name="promise-saves" toy="bag" className="size-24 sm:size-52" />} />
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8">
      {failed && <p role="alert" className="mt-4 text-bad">Your library did not load. Reload the page to try again.</p>}
      {data && (
        <>
          <section className="mt-8">
            <h2 className="mb-3 text-3xl sm:text-4xl">Recently played</h2>
            {data.recent.length ? <GameGrid games={data.recent} /> : <p className="text-soft">Games you play show up here. <Link to="/" className="underline underline-offset-4 hover:text-text">Find one</Link></p>}
          </section>
          <section className="mt-12">
            <h2 className="mb-3 text-3xl sm:text-4xl">Favourites</h2>
            {data.favourites === null ? (
              <div className="panel max-w-md text-soft"><p>Sign in to keep favourites and take your saves to another device.</p><Link to="/signin?next=/library" className="btn btn-primary mt-4">Sign in</Link></div>
            ) : data.favourites.length ? <GameGrid games={data.favourites} /> : <p className="text-soft">Press the heart under a game to keep it here.</p>}
          </section>
        </>
      )}
      </div>
    </>
  );
}
