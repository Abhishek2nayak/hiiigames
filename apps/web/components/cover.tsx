import type { Game } from "@/lib/types";
import { CoverArt, hasArt } from "./art";

export function Cover({ game, className = "" }: { game: Pick<Game, "slug" | "cover" | "title">; className?: string }) {
  if (game.cover) {
    // eslint-disable-next-line @next/next/no-img-element -- already resized and compressed by our API
    return <img src={`/api/v1/covers/${game.cover}`} alt="" width={960} height={720} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  }
  if (hasArt(game.slug)) return <CoverArt slug={game.slug} className={className} />;
  return <span className={`grid place-items-center bg-raised font-display text-xl text-soft ${className}`}>{game.title}</span>;
}
