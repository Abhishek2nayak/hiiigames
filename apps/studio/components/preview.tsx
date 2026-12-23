"use client";

import { GamePlayer } from "@hiii/ui/player";
import { useRef, useState } from "react";

/** Runs an unpublished version, in the same sandbox players get. */
export function Preview({ title, origin }: { title: string; origin: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn h-9 px-3" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>Play preview</button>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`Preview of ${title}`} className="m-auto w-[min(1100px,calc(100vw-16px))] max-w-none rounded-card border border-line bg-page p-3 text-text backdrop:bg-black/70">
        {/* Removed on close, so the game stops running. */}
        {open && <GamePlayer title={title} origin={origin} poster={<span className="block size-full bg-raised" />} className="h-[min(76svh,44rem)] w-full" />}
        <div className="mt-3 flex justify-end"><button type="button" className="btn" onClick={() => dialog.current?.close()}>Close</button></div>
      </dialog>
    </>
  );
}
