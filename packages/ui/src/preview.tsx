import { Monitor, Play, RotateCcw, Smartphone, Tablet } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GamePlayer, type Saves, type ShowAd } from "./player.tsx";

/** Sizes in CSS pixels. The bar below the game comes on top. */
const DEVICES = [
  { name: "Computer", icon: Monitor, size: null }, { name: "Phone", icon: Smartphone, size: [390, 760] },
  { name: "Phone, sideways", icon: Smartphone, size: [760, 390] }, { name: "Tablet", icon: Tablet, size: [820, 1100] },
] as const;
const ADS = { none: "No ad, as it is today", watched: "Ad watched to the end", skipped: "Ad closed early" };
type Line = { id: number; at: number; text: string; note?: string };
const BAR = 48;

/** Runs an unpublished version in the same sandbox players get, with everything the SDK says next to it. Nothing here asks our API for anything. */
export function Preview({ title, origin, children }: { title: string; origin: string; children?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-small" onClick={() => { setOpen(true); dialog.current?.showModal(); }}><Play size={16} fill="currentColor" aria-hidden />{children ?? "Play preview"}</button>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`Preview of ${title}`} className="m-auto max-h-[calc(100svh-16px)] w-[min(1320px,calc(100vw-16px))] max-w-none overflow-y-auto rounded-card pop-in bg-card p-3 text-text backdrop:bg-black/75 sm:p-4">
        {/* Removed on close, so the game stops running. */}
        {open && <Room title={title} origin={origin} onClose={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}

function Room({ title, origin, onClose }: { title: string; origin: string; onClose: () => void }) {
  const [device, setDevice] = useState(0);
  const [round, setRound] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const [answer, setAnswer] = useState<keyof typeof ADS>("none");
  const [ad, setAd] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, unknown> | null>(null);
  const [qr, setQr] = useState("");
  const [scale, setScale] = useState(1);
  const stage = useRef<HTMLDivElement>(null);
  const started = useRef(0);
  const count = useRef(0);
  const kept = useRef<Record<string, unknown> | null>(null);
  const size = DEVICES[device]!.size;

  const say = useCallback((text: string, note?: string) => setLines((old) => [...old.slice(-199), { id: ++count.current, at: started.current ? performance.now() - started.current : 0, text, ...(note ? { note } : {}) }]), []);
  const showAd: ShowAd = async (kind) => {
    say(`ads.${kind}()`, ADS[answer]);
    if (answer === "none") return { shown: false, rewarded: false };
    setAd(kind);
    await new Promise((resolve) => setTimeout(resolve, 2500));
    setAd(null);
    return { shown: true, rewarded: kind === "rewarded" && answer === "watched" };
  };
  // Like the cloud save of a signed-in player, but only in this window.
  const saves: Saves = {
    load: async () => kept.current,
    store: (data) => { kept.current = data; setSaved(data); say("storage.set()", `${JSON.stringify(data).length.toLocaleString("en-US")} of 204,800 characters`); },
  };

  // A phone is taller than most screens of a computer, so it is drawn smaller. The game still sees the real size.
  useLayoutEffect(() => {
    const fit = () => {
      if (!size || !stage.current) return setScale(1);
      setScale(Math.min(1, stage.current.clientWidth / size[0], (innerHeight * 0.74) / (size[1] + BAR)));
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [size]);

  // Only addresses on the internet work on a phone.
  useEffect(() => {
    if (!origin.startsWith("https://")) return;
    void import("qrcode").then(({ toDataURL }) => toDataURL(`${origin}/`, { margin: 2, width: 176 })).then(setQr);
  }, [origin]);

  const [width, height] = size ?? [0, 0];
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Screen" className="flex gap-1 rounded-[15px] bg-black/35 p-1 max-md:hidden">
            {DEVICES.map(({ name, icon: Icon }, i) => (
              <button key={name} type="button" aria-pressed={device === i} onClick={() => setDevice(i)} className={`flex h-10 items-center gap-2 rounded-[11px] px-3 text-[15px] font-semibold transition-colors ${device === i ? "bg-white text-ink" : "text-soft hover:bg-white/10 hover:text-white"}`}><Icon size={17} aria-hidden className={i === 2 ? "rotate-90" : ""} />{name}</button>
            ))}
          </div>
          <button type="button" className="btn btn-small" onClick={() => { setLines([]); setAd(null); setRound(round + 1); }}><RotateCcw size={16} aria-hidden />Start over</button>
          <button type="button" className="btn btn-small ml-auto" onClick={onClose}>Close</button>
        </div>
        <div ref={stage} className={`flex justify-center overflow-hidden ${size ? "rounded-[20px] bg-black/30 py-2" : ""}`} style={size ? { height: (height + BAR) * scale + 16 } : undefined}>
          {/* The same elements for every size, so changing it does not restart the game. */}
          <div className="relative shrink-0 origin-top" style={size ? { width, height: height + BAR, transform: `scale(${scale})` } : { width: "100%", height: "min(74svh, 44rem)" }}>
            <GamePlayer key={round} title={title} origin={origin} poster={<span className="block size-full lit" />} className="size-full rounded-[20px]" saves={saves} showAd={showAd}
              onStart={() => { started.current = performance.now(); say("Play was pressed"); }}
              onEvent={(event) => say(event === "loaded" ? "init()" : `${event}()`, event === "loaded" ? "The game is connected and has loaded" : undefined)}
              onReady={(ms) => say("The game is shown", `${(ms / 1000).toFixed(1)} s after Play`)} />
            {ad && <div role="status" className="absolute inset-0 z-10 grid place-items-center rounded-[20px] bg-black/85 text-center"><p><span className="poster block text-4xl">Pretend ad</span><span className="mt-2 block text-soft">{ad}, over in a moment</span></p></div>}
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:max-h-[82svh] lg:overflow-y-auto">
        <section className="rounded-[18px] bg-black/30 p-4">
          <h3 className="text-xl">What the game says</h3>
          {!lines.length && <p className="mt-1 text-sm text-muted">Press Play. Every call to the SDK shows up here.</p>}
          <ol aria-label="Calls to the SDK" className="mt-2 max-h-60 space-y-1.5 overflow-y-auto text-sm">
            {lines.map((l) => <li key={l.id} className="grid grid-cols-[3.4rem_1fr] gap-2"><span className="text-muted tabular-nums">{(l.at / 1000).toFixed(1)} s</span><span className="min-w-0 break-words"><span className="font-mono text-[13px]">{l.text}</span>{l.note && <span className="block text-muted">{l.note}</span>}</span></li>)}
          </ol>
        </section>
        <label className="block rounded-[18px] bg-black/30 p-4"><span className="font-display text-xl">When it asks for an ad</span>
          <select className="field mt-2 h-11 py-0" value={answer} onChange={(e) => setAnswer(e.target.value as keyof typeof ADS)}>{Object.entries(ADS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        </label>
        <section className="rounded-[18px] bg-black/30 p-4">
          <h3 className="text-xl">Saved by the game</h3>
          {saved && Object.keys(saved).length ? (
            <>
              <pre className="mt-2 max-h-40 overflow-auto font-mono text-[13px] whitespace-pre-wrap break-all text-soft">{JSON.stringify(saved, null, 1)}</pre>
              <button type="button" className="btn btn-small mt-3" onClick={() => { kept.current = {}; setSaved(null); setLines([]); setRound(round + 1); }}>Clear it and start over</button>
            </>
          ) : <p className="mt-1 text-sm text-muted">Nothing yet. It is gone again when you close this window.</p>}
        </section>
        {qr && (
          <section className="flex items-center gap-4 rounded-[18px] bg-black/30 p-4">
            <img src={qr} alt="Address of this preview as a QR code" width={104} height={104} className="rounded-[12px]" />
            <p className="text-sm text-soft"><span className="block font-display text-xl text-text">On your phone</span>Scan it to play this version there. Whoever has the address can open it, so share it with care.</p>
          </section>
        )}
      </div>
    </div>
  );
}
