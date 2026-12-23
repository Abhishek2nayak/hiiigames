import Link from "next/link";
import { categoryName } from "@/lib/categories";
import type { Game } from "@/lib/types";
import { Cover } from "./cover";

export function GameCard({ game, big = false, rank, i = 0 }: { game: Game; big?: boolean; rank?: number; i?: number }) {
  return (
    <div className={`min-w-0 ${i < 6 ? "pop-in" : "rise"} ${big ? "col-span-2 row-span-2" : ""}`} style={{ "--i": i } as React.CSSProperties}>
      <Link href={`/game/${game.slug}`} className="game-card group relative flex h-full flex-col rounded-[24px] bg-card p-1.5">
        <span className="relative block min-h-0 flex-1 overflow-hidden rounded-[18px]">
          <Cover game={game} className={`block w-full ${big ? "aspect-[4/3] h-full" : "aspect-[4/3]"}`} {...(big ? { sizes: "(min-width: 1024px) 560px, 92vw" } : {})} />
          <span className="gleam" />
        </span>
        <span className={`flex items-center justify-between gap-2 px-2 ${big ? "py-3" : "py-2"}`}>
          <span className="min-w-0">
            <span className={`block font-display text-balance ${big ? "truncate text-2xl sm:text-3xl" : "line-clamp-2 text-lg leading-[1.2]"}`}>{game.title}</span>
            <span className="block truncate text-sm text-muted">{big ? game.tagline : game.rating === null ? categoryName(game.category) : `${game.rating}% liked`}</span>
          </span>
          {big && <span aria-hidden className="btn btn-primary hidden font-display text-xl font-normal sm:inline-flex">Play</span>}
        </span>
        {rank !== undefined && <span className={`sticker rank absolute font-display leading-none tabular-nums ${big ? "-top-6 -left-2 text-[84px]" : "-top-4 -left-1.5 text-[52px]"}`}>{rank}</span>}
      </Link>
    </div>
  );
}

export function GameGrid({ games, lead = false, ranked = false, wide = false }: { games: Game[]; lead?: boolean; ranked?: boolean; wide?: boolean }) {
  return (
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${wide ? "md:grid-cols-4" : "lg:grid-cols-5"} ${ranked ? "gap-y-6 sm:gap-y-7" : ""}`}>
      {games.map((game, i) => <GameCard key={game.id} game={game} i={i} big={lead && i === 0} {...(ranked ? { rank: i + 1 } : {})} />)}
    </div>
  );
}
