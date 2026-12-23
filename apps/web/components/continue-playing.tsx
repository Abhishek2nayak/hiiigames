"use client";

import { api } from "@hiii/ui/client";
import { useEffect, useState } from "react";
import { readRecent } from "@/lib/recent";
import type { Game } from "@/lib/types";
import { GameGrid } from "./game-card";

export function ContinuePlaying() {
  const [games, setGames] = useState<Game[]>([]);
  useEffect(() => {
    const slugs = readRecent().slice(0, 5);
    if (!slugs.length) return;
    api<{ games: Game[] }>(`/v1/games?slugs=${slugs.join(",")}`).then(
      (result) => setGames(slugs.flatMap((slug) => result.games.find((g) => g.slug === slug) ?? [])),
      () => {}, // An extra row: the page is complete without it.
    );
  }, []);
  if (!games.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-3xl">Continue playing</h2>
      <GameGrid games={games} />
    </section>
  );
}
