import { useSite } from "@/lib/site";
import type { Game } from "@/lib/types";
import { CoverArt, hasArt } from "./covers";

export function Cover({ game, className = "" }: { game: Pick<Game, "slug" | "cover" | "title">; className?: string }) {
  const picture = useSite().pictures[`covers/${game.slug}`];
  if (game.cover) {
    return <img src={`/api/v1/covers/${game.cover}`} alt="" width={960} height={720} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  }
  if (picture) return <img src={picture} alt="" width={960} height={720} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  if (hasArt(game.slug)) return <CoverArt slug={game.slug} className={className} />;
  return <span className={`grid place-items-center bg-sky p-3 text-center font-display text-xl text-ink ${className}`}>{game.title}</span>;
}
