"use client";

import { connectGame } from "@hiii/sdk/host";
import { Maximize, Play } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

type Saves = NonNullable<Parameters<typeof connectGame>[0]["saves"]>;
const SLOW_AFTER_MS = 15_000;
/** Games without our SDK cannot say they are ready, so they are shown a moment after their page loads. */
const NO_SDK_WAIT_MS = 2500;

export function GamePlayer({ title, origin, poster, saves, onStart, onReady, className = "" }: {
  title: string; origin: string; poster: ReactNode; saves?: Saves | undefined; onStart?: () => void; onReady?: () => void; className?: string;
}) {
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"loading" | "slow" | "ready">("loading");
  const [canFullscreen, setCanFullscreen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // Kept in a ref, so a new function from the parent does not restart the game.
  const latest = useRef({ saves, onReady });
  latest.current = { saves, onReady };

  // iPhones have no fullscreen for normal pages, so the button is only shown where it works.
  useEffect(() => setCanFullscreen(document.fullscreenEnabled), []);

  useEffect(() => {
    const iframe = frame.current;
    if (!started || !iframe) return;
    let ready = false;
    let fallback: ReturnType<typeof setTimeout>;
    const show = () => {
      if (ready) return;
      ready = true;
      setStatus("ready");
      iframe.focus();
      latest.current.onReady?.();
    };
    const disconnect = connectGame({
      iframe,
      gameOrigin: origin,
      onEvent: (event) => event === "loaded" && show(),
      // No ad provider yet. Games get the same answer as when no ad is available.
      showAd: async () => ({ shown: false, rewarded: false }),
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
    <div ref={shell} className={`relative flex flex-col overflow-hidden rounded-card bg-card ${className}`}>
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
          <div className="flex h-11 items-center justify-between border-t border-line px-4">
            <span className="truncate font-medium">{title}</span>
            {canFullscreen && (
              <button type="button" className="-mr-2 flex h-9 items-center gap-2 rounded-control px-2 text-soft transition-colors hover:text-text" onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void shell.current?.requestFullscreen();
                frame.current?.focus();
              }}>
                <Maximize size={16} strokeWidth={1.75} aria-hidden /> Fullscreen
              </button>
            )}
          </div>
          {status !== "ready" && (
            <div role="status" className="absolute inset-0 grid place-items-center bg-card p-6 text-center">
              {status === "loading" ? <p className="text-soft">Loading {title}</p> : (
                <div>
                  <p>This is taking longer than usual. Check your connection, then try again.</p>
                  <button type="button" className="btn mt-4" onClick={() => location.reload()}>Reload page</button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <button type="button" aria-label={`Play ${title}`} className="group relative size-full" onClick={() => { setStarted(true); onStart?.(); }}>
          {poster}
          <span className="absolute inset-0 grid place-items-center bg-black/30 transition-colors group-hover:bg-black/20">
            <span className="btn btn-primary h-14 rounded-2xl px-7 text-lg shadow-[0_8px_24px_rgb(0_0_0/0.35)]"><Play size={18} fill="currentColor" strokeWidth={0} aria-hidden /> Play</span>
          </span>
        </button>
      )}
    </div>
  );
}
