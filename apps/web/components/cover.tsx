import { useSite } from "@/lib/site";
import type { Game } from "@/lib/types";
import { CoverArt, hasArt } from "./covers";

export function Cover({ game, className = "", first = false, "data-off": off }: { game: Pick<Game, "slug" | "cover" | "title">; className?: string; /** On screen right away, so it is not put off. */ first?: boolean; "data-off"?: string | undefined }) {
  const picture = useSite().pictures[`covers/${game.slug}`];
  const source = game.cover ? `/api/v1/covers/${game.cover}` : picture;
  if (source) return <img src={source} alt="" width={960} height={720} loading={first ? "eager" : "lazy"} decoding="async" data-off={off} className={`object-cover ${className}`} />;
  return (
    <span data-off={off} className={`block overflow-hidden ${className}`}>
      {hasArt(game.slug) ? <CoverArt slug={game.slug} className="size-full" /> : <span className="grid size-full place-items-center bg-sky p-3 text-center font-display text-xl text-ink">{game.title}</span>}
    </span>
  );
}
