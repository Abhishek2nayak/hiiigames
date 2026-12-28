import { Play } from "lucide-react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { categoryName } from "@/lib/categories";
import { count } from "@/lib/format";
import { gameTint } from "@/lib/tint";
import type { Game } from "@/lib/types";
import { Clip, useClips } from "./clip";
import { Cover } from "./cover";

/** A mouse that only passes over a card should not load its clip. */
const REST_MS = 180;

/** Turns the card towards the mouse. */
function lean({ pointerType, clientX, clientY, currentTarget }: PointerEvent<HTMLElement>) {
  if (pointerType !== "mouse") return;
  const box = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--ry", `${((clientX - box.left) / box.width - 0.5) * 12}deg`);
  currentTarget.style.setProperty("--rx", `${(0.5 - (clientY - box.top) / box.height) * 10}deg`);
}

type Props = { game: Game; first?: boolean; small?: boolean; /** Large type, for cards that get a lot of room. */ lead?: boolean; rank?: number; className?: string };
export function GameCard({ game, first = false, small = false, lead = false, rank, className = "" }: Props) {
  const [live, setLive] = useState(false);
  const clips = useClips();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Link to={`/game/${game.slug}`} prefetch="intent" style={gameTint(game)} className={`game-card reveal relative block min-w-0 ${lead ? "min-h-64" : "aspect-[4/3]"} ${className}`} onPointerMove={lean}
      onPointerEnter={() => { if (clips) timer.current = setTimeout(() => setLive(true), REST_MS); }} onPointerLeave={() => { clearTimeout(timer.current); setLive(false); }}>
      <span className="frame absolute inset-0 block"><span className="frame-in relative block size-full">
        <Cover game={game} first={first} className="face absolute inset-0 size-full object-[50%_30%]" />
        {live && <Clip slug={game.slug} />}
        <span className="card-shade absolute inset-0" />
        <span className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 text-left text-white ${small ? "px-3.5 pb-3" : "px-4 pb-4 sm:px-6 sm:pb-5"}`}>
          <span className="min-w-0">
            <span className={`poster block pr-1 ${small ? "text-xl" : lead ? "text-4xl sm:text-6xl" : "text-[25px] sm:text-[34px]"}`}>{game.title}</span>
            <span className={`card-kind mt-1.5 block truncate font-semibold ${small ? "text-[13px]" : "text-sm sm:text-base"}`}>{categoryName(game.category)}{rank !== undefined && game.plays > 0 && `, ${count(game.plays)} ${game.plays === 1 ? "play" : "plays"}`}{game.rating !== null && `, ${game.rating}% liked`}</span>
          </span>
          {!small && <span aria-hidden className={`card-play grid shrink-0 place-items-center text-ink max-sm:hidden ${lead ? "size-16" : "size-13"}`}><Play size={lead ? 26 : 20} fill="currentColor" strokeWidth={0} /></span>}
        </span>
      </span></span>
      {rank !== undefined && <span className={`rank poster absolute top-0 right-5 grid place-items-center text-ink ${lead ? "h-24 w-19 text-6xl" : "h-15 w-12 text-4xl"}`}><span className="sr-only">Place </span>{rank}</span>}
    </Link>
  );
}

export function GameGrid({ games, first = false, lead = false }: { games: Game[]; first?: boolean; lead?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
      {games.map((game, i) => <GameCard key={game.id} game={game} first={first && i < 3} lead={lead && i === 0} className={lead && i === 0 ? "col-span-2" : ""} />)}
    </div>
  );
}

/** The most played, with first place four times the size of the rest. */
export function TopFive({ games }: { games: Game[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
      {games.map((game, i) => <GameCard key={game.id} game={game} rank={i + 1} lead={i === 0} className={i === 0 ? "col-span-2 row-span-2" : ""} />)}
    </div>
  );
}
