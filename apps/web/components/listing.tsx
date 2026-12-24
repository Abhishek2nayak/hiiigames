import { OnePal, type ToyName } from "@hiii/ui/toys";
import type { ReactNode } from "react";
import type { Game } from "@/lib/types";
import { Band } from "./band";
import { CategoryRow } from "./category-row";
import { GameGrid } from "./game-card";
import { Picture } from "./picture";

export function Listing({ title, note, games, empty, color = "#4fd2f5", picture = "cat-arcade", toy = "gamepad", active, more = [] }: { title: string; note?: ReactNode; games: Game[]; empty: ReactNode; color?: string; picture?: string; toy?: ToyName; active?: string; more?: Game[] }) {
  return (
    <>
      <Band title={title} note={note} color={color} art={<Picture name={picture} toy={toy} sizes="200px" className="toy-bob size-24 sm:size-44" />} />
      <div className="mx-auto max-w-[1240px] px-4 pt-3 sm:px-6">
        <CategoryRow {...(active ? { active } : {})} />
        <div className="mt-5">
          {games.length ? <GameGrid games={games} /> : (
            <div className="panel flex max-w-2xl flex-wrap items-center gap-6"><Picture name="empty" className="size-28"><OnePal color="sky" face="oops" className="size-28" /></Picture><div className="min-w-56 flex-1">{empty}</div></div>
          )}
        </div>
        {more.length > 0 && <section className="mt-12"><h2 className="mb-4 text-3xl sm:text-4xl">More to play</h2><GameGrid games={more} /></section>}
      </div>
    </>
  );
}
