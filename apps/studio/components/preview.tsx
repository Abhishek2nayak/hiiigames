"use client";

import { GamePlayer } from "@hiii/ui/player";
import { Play } from "lucide-react";
import { useRef, useState } from "react";

/** Runs an unpublished version, in the same sandbox players get. */
export function Preview({ title, origin }: { title: string; origin: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-small" onClick={() => { setOpen(true); dialog.current?.showModal(); }}><Play size={16} fill="currentColor" aria-hidden />Play preview</button>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`Preview of ${title}`} className="m-auto w-[min(1100px,calc(100vw-16px))] max-w-none rounded-card pop-in bg-card p-3 text-text backdrop:bg-ink/70">
        {/* Removed on close, so the game stops running. */}
        {open && <GamePlayer title={title} origin={origin} poster={<span className="block size-full bg-sky" />} className="rounded-[20px] h-[min(76svh,44rem)] w-full" />}
        <div className="mt-3 flex justify-end"><button type="button" className="btn" onClick={() => dialog.current?.close()}>Close</button></div>
      </dialog>
    </>
  );
}
