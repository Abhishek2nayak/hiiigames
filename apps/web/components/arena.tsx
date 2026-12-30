import { Pause, Play, SkipForward } from "lucide-react";
import { type CSSProperties, type PointerEvent, useEffect, useState } from "react";
import { Link } from "react-router";
import { categoryName } from "@/lib/categories";
import { gameTint } from "@/lib/tint";
import type { Game } from "@/lib/types";
import { Clip, useClips } from "./clip";
import { Cover } from "./cover";

const STEP_MS = 4500;
/** Places on the board, in the order the games move through them. Their sizes are in globals.css. */
const PLACES = 8;
const BIG = [0, 4];

/** Lights that run along the lines of the grid: [down?, line, seconds, head start]. */
const RUNS = [[false, 1, 7, 0], [true, 5, 6, 2], [false, 4, 9, 5], [true, 16, 8, 1], [false, 7, 8, 3], [true, 11, 7, 4], [true, 1, 9, 6]] as const;

/** Tells the styles where the mouse is, for the light on the grid and the lean of the board. */
function follow({ pointerType, clientX, clientY, currentTarget }: PointerEvent<HTMLElement>) {
  if (pointerType !== "mouse") return;
  const box = currentTarget.getBoundingClientRect();
  const x = clientX - box.left, y = clientY - box.top;
  currentTarget.style.setProperty("--mx", `${x}px`);
  currentTarget.style.setProperty("--my", `${y}px`);
  currentTarget.style.setProperty("--lean-y", `${(x / box.width - 0.5) * 7}deg`);
  currentTarget.style.setProperty("--lean-x", `${(0.5 - y / box.height) * 5}deg`);
}

/** The top of the home page: a board of games that keep sliding round, each getting its turn in the big places. */
export function Arena({ games }: { games: Game[] }) {
  const [step, setStep] = useState(0);
  const [calm, setCalm] = useState(true);
  const [held, setHeld] = useState(false);
  const [near, setNear] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const clips = useClips();
  useEffect(() => setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const moving = !calm && !held && !near;
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [step, moving]);
  const place = (i: number) => (i + step) % PLACES;
  const front = games.find((_, i) => place(i) === 0) ?? games[0]!;
  const key = "board-key grid size-12 place-items-center text-white transition-colors sm:size-14";

  return (
    <section aria-label="Games in front" className="arena relative isolate -mt-18 overflow-hidden pt-18 lg:-mt-22 lg:pt-22" style={gameTint(front)} onPointerMove={follow}
      onPointerLeave={({ currentTarget }) => { currentTarget.style.setProperty("--lean-x", "0deg"); currentTarget.style.setProperty("--lean-y", "0deg"); }}>
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="grid-lines absolute inset-y-0">
          {RUNS.map(([down, line, seconds, start], i) => <span key={i} className={`absolute ${down ? "run-down" : "run-along"}`} style={{ "--line": line, "--time": `${seconds}s`, "--start": `${-start}s` } as CSSProperties} />)}
        </div>
        <div className="grid-light absolute inset-0"><div className="grid-lines absolute inset-y-0" /></div>
      </div>
      <div className="mx-auto max-w-[1600px] px-4 pt-5 pb-8 sm:px-8 sm:pt-7 sm:pb-12">
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-6">
          <h2 className="arena-title poster text-[clamp(38px,5.6vw,88px)]">Pick. Click. Play.</h2>
          {!calm && (
            <div className="flex shrink-0 gap-1.5 sm:gap-2">
              <button type="button" aria-label={held ? "Let the games move" : "Stop the games moving"} onClick={() => setHeld(!held)} className={key}>{held ? <Play size={20} fill="currentColor" strokeWidth={0} aria-hidden /> : <Pause size={20} fill="currentColor" strokeWidth={0} aria-hidden />}</button>
              <button type="button" aria-label="Move the games on" onClick={() => setStep(step + 1)} className={key}><SkipForward size={20} fill="currentColor" aria-hidden /></button>
            </div>
          )}
        </div>
        <div className="board-room" onPointerEnter={(event) => event.pointerType === "mouse" && setNear(true)} onPointerLeave={() => { setNear(false); setOver(null); }}>
          <div className="board relative">
            {games.slice(0, PLACES).map((game, i) => {
              const at = place(i), big = BIG.includes(at);
              return (
                <Link key={game.id} to={`/game/${game.slug}`} data-place={at} data-big={big || undefined} style={{ ...gameTint(game), "--at": at } as CSSProperties} className="tile absolute block"
                  onPointerEnter={(event) => event.pointerType === "mouse" && setOver(game.id)}>
                  <span className="frame tile-frame block size-full"><span className="frame-in relative block size-full">
                    <Cover game={game} first className="tile-face absolute inset-0 size-full object-[50%_30%]" />
                    {clips && (big || over === game.id) && <Clip slug={game.slug} />}
                    <span className="card-shade absolute inset-0" />
                    {big && <span aria-hidden className="tile-shine absolute inset-0" />}
                    <span className="tile-text absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 text-white">
                      <span className="min-w-0">
                        <span className="tile-name poster" style={{ "--long": Math.min(1.7, Math.max(1, game.title.length / 12)) } as CSSProperties}>{game.title}</span>
                        <span className="tile-line mt-2 block font-semibold">{game.tagline}</span>
                        <span className="sr-only">{categoryName(game.category)}</span>
                      </span>
                      <span aria-hidden className="tile-play play-key flex h-14 shrink-0 items-center gap-2.5 px-8 text-xl"><Play size={19} fill="currentColor" strokeWidth={0} />Play</span>
                    </span>
                  </span></span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
