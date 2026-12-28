import { useEffect, useState } from "react";
import { useSite } from "@/lib/site";

/** A few seconds of the game being played, shown over its cover once it runs. Nothing for games without one. */
export function Clip({ slug, paused = false }: { slug: string; paused?: boolean }) {
  const source = useSite().pictures[`previews/${slug}`];
  const [running, setRunning] = useState(false);
  if (!source || paused) return null;
  return <video src={source} muted loop autoPlay playsInline aria-hidden data-on={running || undefined} onPlaying={() => setRunning(true)} className="clip absolute inset-0 size-full object-cover" />;
}

/** True where clips fit: a mouse, and nobody asking for less motion. */
export function useClips() {
  const [fits, setFits] = useState(false);
  useEffect(() => setFits(matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches), []);
  return fits;
}
