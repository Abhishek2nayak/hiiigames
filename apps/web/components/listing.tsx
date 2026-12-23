import type { ReactNode } from "react";
import type { Game } from "@/lib/types";
import { GameGrid } from "./game-card";

export function Listing({ title, note, games, empty }: { title: string; note?: ReactNode; games: Game[]; empty: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6">
      <h1 className="text-4xl leading-tight">{title}</h1>
      {note && <p className="mt-1 text-soft">{note}</p>}
      <div className="mt-6">{games.length ? <GameGrid games={games} /> : <div className="max-w-md text-soft">{empty}</div>}</div>
    </div>
  );
}
