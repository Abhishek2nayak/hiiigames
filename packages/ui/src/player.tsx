import { connectGame, type GameEvent } from "@hiii/sdk/host";
import { Maximize, Play } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Pals, Toy } from "./toys.tsx";

type Host = Parameters<typeof connectGame>[0];
export type Saves = NonNullable<Host["saves"]>;
export type ShowAd = Host["showAd"];
const SLOW_AFTER_MS = 15_000;
/** Games without our SDK cannot say they are ready, so they are shown a moment after their page loads. */
const NO_SDK_WAIT_MS = 2500;

export function GamePlayer({ title, origin, poster, intro, saves, onStart, onReady, onEvent, showAd, className = "" }: {
  title: string; origin: string; poster: ReactNode; /** Shown above the Play button. */ intro?: ReactNode; saves?: Saves | undefined; onStart?: () => void; /** Called with the time from pressing Play until the game was ready. */
  onReady?: (ms: number) => void; /** What the game tells us through the SDK. */ onEvent?: (event: GameEvent) => void; showAd?: ShowAd; className?: string;
}) {
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"loading" | "slow" | "ready">("loading");
  const [canFullscreen, setCanFullscreen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // Kept in a ref, so a new function from the parent does not restart the game.
  const latest = useRef({ saves, onReady, onEvent, showAd });
  latest.current = { saves, onReady, onEvent, showAd };

  // iPhones have no fullscreen for normal pages, so the button is only shown where it works.
  useEffect(() => setCanFullscreen(document.fullscreenEnabled), []);

  useEffect(() => {
    const iframe = frame.current;
    if (!started || !iframe) return;
    let ready = false;
    const pressed = performance.now();
    let fallback: ReturnType<typeof setTimeout>;
    const show = () => {
      if (ready) return;
      ready = true;
      setStatus("ready");
      iframe.focus();
      latest.current.onReady?.(Math.round(performance.now() - pressed));
    };
    const disconnect = connectGame({
      iframe,
      gameOrigin: origin,
      onEvent: (event) => { latest.current.onEvent?.(event); if (event === "loaded") show(); },
      // No ad provider yet. Games get the same answer as when no ad is available.
      showAd: async (kind) => latest.current.showAd?.(kind) ?? { shown: false, rewarded: false },
      saves: latest.current.saves,
    });
    const onLoad = () => { fallback = setTimeout(show, NO_SDK_WAIT_MS); };
    iframe.addEventListener("load", onLoad);
    // Set only now, so the game cannot say hello before anyone is listening.
    iframe.src = `${origin}/`;
    const timer = setTimeout(() => setStatus((current) => (current === "loading" ? "slow" : current)), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      clearTimeout(fallback);
      iframe.removeEventListener("load", onLoad);
      disconnect();
    };
  }, [started, origin]);

  return (
    <div ref={shell} className={`relative flex flex-col overflow-hidden rounded-card bg-ink ${className}`}>
      {started ? (
        <>
          <iframe
            ref={frame}
            title={title}
            // allow-same-origin gives the game its own separate origin, not ours.
            // Never add allow-top-navigation or allow-popups.
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            allow="autoplay; fullscreen; gamepad"
            referrerPolicy="origin"
            className="min-h-0 w-full flex-1 border-0"
          />
          {/* Below the game, never on top of it: a floating button gets tapped by mistake. */}
          <div className="flex h-12 items-center justify-between px-4 text-white">
            <span className="truncate font-medium">{title}</span>
            {canFullscreen && (
              <button type="button" className="-mr-2 flex h-10 items-center gap-2 rounded-control px-3 font-medium transition-colors hover:bg-white/15" onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void shell.current?.requestFullscreen();
                frame.current?.focus();
              }}>
                <Maximize size={16} strokeWidth={1.75} aria-hidden /> Fullscreen
              </button>
            )}
          </div>
          {status !== "ready" && (
            <div role="status" className="game-loading absolute inset-0 rays grid place-items-center bg-sky p-6 text-center">
              {status === "loading" ? (
                <div>
                  <Pals className="mx-auto h-32 sm:h-44" />
                  <span className="mx-auto mt-5 block h-10 w-64 overflow-hidden rounded-full bg-sun shadow-[inset_0_0_0_5px_var(--color-royal)]"><span className="block h-full w-full" style={{ animation: "slide 1.5s linear infinite" }}><Toy name="bowl" className="toy-roll mx-auto size-10 p-1.5" /></span></span>
                  <p className="mt-3 font-display text-xl">Loading {title}</p>
                </div>
              ) : (
                <div className="panel max-w-sm">
                  <p>This is taking longer than usual. Check your connection, then try again.</p>
                  <button type="button" className="btn btn-primary mt-4" onClick={() => location.reload()}>Reload page</button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <button type="button" aria-label={`Play ${title}`} className="group relative size-full" onClick={() => { setStarted(true); onStart?.(); }}>
          {poster}
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-ink/25 transition-colors group-hover:bg-ink/10">
            {intro}
            <span className="btn btn-primary btn-large px-10 font-display text-2xl font-normal group-hover:scale-105"><Play size={22} fill="currentColor" strokeWidth={0} aria-hidden /> Play</span>
          </span>
        </button>
      )}
    </div>
  );
}
