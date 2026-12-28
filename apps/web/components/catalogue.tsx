import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import type { Game } from "@/lib/types";
import { GameGrid } from "./game-card";

/** Every game, narrowed down on the spot. Only kinds that have games are offered. */
export function Catalogue({ games }: { games: Game[] }) {
  const [kind, setKind] = useState("");
  const kinds = [{ id: "", name: "All" }, ...CATEGORIES.filter((c) => games.some((g) => g.category === c.id))];
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="section-title">All games</h2>
        <div role="group" aria-label="Kind of game" className="scroll-row -mx-4 flex gap-1 px-4 max-sm:w-[100vw] sm:mx-0 sm:px-0">
          {kinds.map(({ id, name }) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className="h-11 shrink-0 px-4 font-bold text-soft transition-colors hover:text-text aria-pressed:bg-sun aria-pressed:text-ink [clip-path:polygon(9px_0,100%_0,calc(100%-9px)_100%,0_100%)]">{name}</button>)}
        </div>
      </div>
      <GameGrid games={kind ? games.filter((g) => g.category === kind) : games} lead={!kind} />
    </section>
  );
}
