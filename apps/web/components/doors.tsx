import { Play } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { categoryName } from "@/lib/categories";
import { gameTint } from "@/lib/tint";
import type { Game } from "@/lib/types";
import { Cover } from "./cover";

/** Tall panels side by side. The one under the mouse slides open. */
export function Doors({ games }: { games: Game[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="doors scroll-row -mx-4 flex gap-3 px-4 sm:-mx-8 sm:gap-4 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0">
      {games.map((game, i) => (
        <Link key={game.id} to={`/game/${game.slug}`} prefetch="intent" style={gameTint(game)} data-on={i === at ? "" : undefined} onPointerEnter={(event) => event.pointerType === "mouse" && setAt(i)} onFocus={() => setAt(i)}
          className="door relative block h-[340px] shrink-0 max-lg:w-[74vw] max-lg:max-w-96 lg:h-[460px] lg:min-w-0 lg:shrink">
          <span className="frame block size-full"><span className="frame-in relative block size-full">
            <Cover game={game} className="face absolute inset-0 size-full" />
            <span className="card-shade absolute inset-0" />
            <span aria-hidden className="door-side poster absolute bottom-6 left-1/2 text-4xl whitespace-nowrap text-white max-lg:hidden">{game.title}</span>
            <span className="door-front absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-7">
              <span className="min-w-0"><span className="poster block text-4xl whitespace-nowrap sm:text-6xl">{game.title}</span><span className="mt-2 block font-semibold whitespace-nowrap max-sm:whitespace-normal">{game.tagline}</span><span className="sr-only">{categoryName(game.category)}</span></span>
              <span aria-hidden className="card-play is-on grid size-16 shrink-0 place-items-center text-ink max-sm:hidden"><Play size={26} fill="currentColor" strokeWidth={0} /></span>
            </span>
          </span></span>
        </Link>
      ))}
    </div>
  );
}
