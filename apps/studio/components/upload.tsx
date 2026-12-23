"use client";

import { ApiError, api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction } from "@hiii/ui/hooks";
import { useState } from "react";
import { size } from "@/lib/format";

const MAX_BYTES = 100 * 1024 ** 2;

/** XMLHttpRequest, because fetch cannot report upload progress. */
function send(url: string, file: File, onProgress: (part: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", "application/zip");
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    request.onerror = () => reject(new ApiError(0, "offline", "The upload was interrupted. Try again"));
    request.onload = () => {
      if (request.status < 300) return resolve();
      let message = "The upload failed. Try again";
      try { message = JSON.parse(request.responseText).error.message; } catch { /* Not our error format. */ }
      reject(new ApiError(request.status, "upload", message));
    };
    request.send(file);
  });
}

export function Upload({ gameId, first, onDone }: { gameId: string; first: boolean; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [part, setPart] = useState(0);
  const { busy, error, run } = useAction();
  return (
    <form className="panel" onSubmit={(event) => {
      event.preventDefault();
      if (!file) return;
      const form = event.currentTarget;
      const notes = String(new FormData(form).get("notes"));
      void run(async () => {
        if (file.size > MAX_BYTES) throw new ApiError(413, "too_large", "The ZIP is larger than 100 MB");
        setPart(0);
        const { uploadUrl } = await api<{ uploadUrl: string }>(`/v1/studio/games/${gameId}/versions`, { body: { notes } });
        await send(uploadUrl, file, setPart);
        setFile(null);
        form.reset();
      }).then(onDone);
    }}>
      <h2 className="text-lg">{first ? "Upload your game" : "Upload a new version"}</h2>
      <label className="mt-3 flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-control border border-dashed border-line bg-page p-4 text-center transition-colors focus-within:border-sun hover:border-muted"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) setFile(e.dataTransfer.files[0] ?? null); }}>
        <span className="font-medium">{file ? file.name : "Choose a ZIP, or drop it here"}</span>
        <span className="text-sm text-muted">{file ? size(file.size) : "Up to 100 MB, with index.html at the top"}</span>
        <input type="file" name="zip" accept=".zip,application/zip" aria-label="Game ZIP" disabled={busy} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      {file && <label className="mt-4 block"><span className="font-medium">What changed</span><input name="notes" maxLength={500} placeholder={first ? "First version" : ""} className="field mt-1 h-10" /></label>}
      <div className="mt-4 empty:hidden"><Problem>{error?.message}</Problem></div>
      {file && <button className="btn btn-primary mt-4 tabular-nums" disabled={busy}>{busy ? `Uploading ${Math.round(part * 100)}%` : "Upload"}</button>}
    </form>
  );
}
