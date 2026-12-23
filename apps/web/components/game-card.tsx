import Link from "next/link";
import { categoryName } from "@/lib/categories";
import type { Game } from "@/lib/types";
import { Cover } from "./cover";

export function GameCard({ game, big = false }: { game: Game; big?: boolean }) {
  return (
    <Link href={`/game/${game.slug}`} className={`group block min-w-0 ${big ? "col-span-2 row-span-2" : ""}`}>
      <span className="relative block overflow-hidden rounded-[14px]">
        <Cover game={game} className="block aspect-[4/3] w-full" />
        <span className="absolute inset-0 rounded-[14px] border-2 border-transparent transition-colors duration-150 group-hover:border-sun" />
      </span>
      <span className={`mt-2 block truncate font-display font-semibold transition-colors group-hover:text-sun ${big ? "text-2xl leading-8" : "text-[17px] leading-6"}`}>{game.title}</span>
      <span className="block truncate text-sm text-muted">{big ? game.tagline : game.rating === null ? categoryName(game.category) : `${game.rating}% liked`}</span>
    </Link>
  );
}

export function GameGrid({ games, lead = false }: { games: Game[]; lead?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
      {games.map((game, i) => <GameCard key={game.id} game={game} big={lead && i === 0} />)}
    </div>
  );
}
