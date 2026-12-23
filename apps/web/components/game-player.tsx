"use client";

import { connectGame } from "@hiii/sdk/host";
import { useEffect, useRef, useState } from "react";
import { Trio } from "./trio";

const SLOW_AFTER_MS = 15_000;

export function GamePlayer({ title, origin }: { title: string; origin: string }) {
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"loading" | "slow" | "ready">("loading");
  const [canFullscreen, setCanFullscreen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  // iPhones have no fullscreen for normal pages, so the button is only shown where it works.
  useEffect(() => setCanFullscreen(document.fullscreenEnabled), []);

  useEffect(() => {
    const iframe = frame.current;
    if (!started || !iframe) return;
    const disconnect = connectGame({
      iframe,
      gameOrigin: origin,
      onEvent: (event) => {
        if (event !== "loaded") return;
        setStatus("ready");
        iframe.focus();
      },
      // No ad provider yet. Games get the same answer as when no ad is available.
      showAd: async () => ({ shown: false, rewarded: false }),
    });
    // Set only now, so the game cannot say hello before anyone is listening.
    iframe.src = `${origin}/`;
    const timer = setTimeout(
      () => setStatus((current) => (current === "loading" ? "slow" : current)),
      SLOW_AFTER_MS,
    );
    return () => {
      clearTimeout(timer);
      disconnect();
    };
  }, [started, origin]);

  return (
    <div
      ref={shell}
      className="relative flex h-[min(76svh,44rem)] min-h-80 flex-col overflow-hidden rounded-3xl bg-ink text-white"
    >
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
          {status !== "ready" && (
            <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink p-6 text-center">
              <Trio className="h-20" />
              {status === "loading" ? (
                <p>Loading {title}…</p>
              ) : (
                <>
                  <p>This is taking longer than usual. Check your connection, then try again.</p>
                  <button type="button" className="btn" onClick={() => location.reload()}>
                    Reload page
                  </button>
                </>
              )}
            </div>
          )}
          {/* Below the game, never on top of it: a floating button gets tapped by mistake. */}
          {canFullscreen && (
            <div className="flex justify-end border-t border-white/10 px-2">
              <button
                type="button"
                className="flex h-11 cursor-pointer items-center gap-2 rounded-lg px-3 font-semibold text-white/85 hover:text-white focus-visible:-outline-offset-4 focus-visible:outline-white"
                onClick={() => {
                  if (document.fullscreenElement) document.exitFullscreen();
                  else shell.current?.requestFullscreen();
                  frame.current?.focus();
                }}
              >
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 2H2v5M13 2h5v5M7 18H2v-5M13 18h5v-5" />
                </svg>
                Fullscreen
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex size-full flex-col items-center justify-end gap-7">
          <button type="button" className="btn" onClick={() => setStarted(true)}>
            Play {title}
          </button>
          <Trio lifts={[34, 8, 52]} className="h-[55%] translate-y-2" />
        </div>
      )}
    </div>
  );
}
