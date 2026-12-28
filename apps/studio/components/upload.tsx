import { ApiError, api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction } from "@hiii/ui/hooks";
import { Toy } from "@hiii/ui/toys";
import { FileArchive } from "lucide-react";
import { useState } from "react";
import { size } from "@/lib/format";

/** The API and Cloudflare refuse anything larger. */
const MAX_BYTES = 95 * 1024 ** 2;

type Target = { url: string; headers: Record<string, string> };
/** XMLHttpRequest, because fetch cannot report upload progress. */
function send({ url, headers }: Target, file: File, onProgress: (part: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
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

/** Sends one ZIP to an existing game, straight to where it is stored. Then it waits for its checks. */
export async function uploadVersion(gameId: string, file: File, notes: string, onProgress: (part: number) => void) {
  if (file.size > MAX_BYTES) throw new ApiError(413, "too_large", "The ZIP is larger than 95 MB");
  onProgress(0);
  const { id, upload } = await api<{ id: string; upload: Target }>(`/v1/studio/games/${gameId}/versions`, { body: { notes, bytes: file.size } });
  await send(upload, file, onProgress);
  await api(`/v1/studio/games/${gameId}/versions/${id}/uploaded`, { body: {} });
}

export function DropZone({ file, busy, part, onFile }: { file: File | null; busy: boolean; part: number; onFile: (file: File | null) => void }) {
  const [over, setOver] = useState(false);
  return (
    <label className={`relative flex min-h-44 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[22px] border-[3px] border-dashed p-5 text-center transition-[background-color,border-color,transform] duration-200 focus-within:border-royal ${over ? "scale-[1.02] border-royal bg-[#fff3c4]" : "border-ink/25 bg-raised hover:border-royal"}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) onFile(e.dataTransfer.files[0] ?? null); }}>
      {file ? <FileArchive size={48} strokeWidth={1.75} aria-hidden className="pop-in text-royal" /> : <Toy name="box" className={`size-20 ${over ? "toy-hop" : ""}`} />}
      <span className={`mt-2 max-w-full text-lg leading-6 font-semibold text-balance ${file ? "truncate" : ""}`}>{file ? file.name : "Drop your ZIP here, or choose it"}</span>
      <span className="text-sm text-muted tabular-nums">{busy && file ? `Uploading ${Math.round(part * 100)}%` : file ? `${size(file.size)}. Choose again to replace it` : "Up to 95 MB, with index.html at the top"}</span>
      {busy && file && <span aria-hidden className="absolute inset-x-0 bottom-0 h-3 origin-left bg-good transition-transform duration-200" style={{ transform: `scaleX(${part})` }} />}
      <input type="file" name="zip" accept=".zip,application/zip" aria-label="Game ZIP" disabled={busy} className="sr-only" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </label>
  );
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
        await uploadVersion(gameId, file, notes, setPart);
        setFile(null);
        form.reset();
      }).then(onDone);
    }}>
      <h2 className="mb-4 text-2xl">{first ? "Upload your game" : "Upload a new version"}</h2>
      <DropZone file={file} busy={busy} part={part} onFile={setFile} />
      {file && <label className="mt-4 block"><span className="font-semibold">What changed</span><input name="notes" maxLength={500} placeholder={first ? "First version" : ""} className="field mt-1.5 h-12" /></label>}
      <div className="mt-4 empty:hidden"><Problem>{error?.message}</Problem></div>
      {file && <button className="btn btn-primary btn-large mt-4 w-full" disabled={busy}>{busy ? "Uploading" : "Upload"}</button>}
    </form>
  );
}
