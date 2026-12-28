import { api } from "@hiii/ui/client";
import { useEffect, useState } from "react";
import { readRecent } from "@/lib/recent";
import type { Game } from "@/lib/types";
import { GameCard } from "./game-card";

export function ContinuePlaying() {
  const [games, setGames] = useState<Game[]>([]);
  useEffect(() => {
    const slugs = readRecent().slice(0, 4);
    if (!slugs.length) return;
    api<{ games: Game[] }>(`/v1/games?slugs=${slugs.join(",")}`).then(
      (result) => setGames(slugs.flatMap((slug) => result.games.find((g) => g.slug === slug) ?? [])),
      () => {}, // An extra row: the page is complete without it.
    );
  }, []);
  if (!games.length) return null;
  return (
    <section>
      <h2 className="section-title mb-6">Continue playing</h2>
      <ul className="scroll-row -mx-4 flex gap-3 px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:px-0 lg:grid-cols-4">
        {games.map((game) => <li key={game.id} className="shrink-0 max-sm:w-52"><GameCard game={game} /></li>)}
      </ul>
    </section>
  );
}
