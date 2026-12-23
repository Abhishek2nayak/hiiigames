"use client";

import Image from "next/image";
import { createContext, type ReactNode, useContext } from "react";
import type { Game } from "@/lib/types";
import { CoverArt, hasArt } from "./covers";

const CoverPictures = createContext<Record<string, string>>({});
/** Finished covers from public/assets/covers, given once in the layout. */
export const CoverProvider = ({ pictures, children }: { pictures: Record<string, string>; children: ReactNode }) => <CoverPictures value={pictures}>{children}</CoverPictures>;

export function Cover({ game, className = "", sizes = "(min-width: 1024px) 240px, 45vw" }: { game: Pick<Game, "slug" | "cover" | "title">; className?: string; sizes?: string }) {
  const picture = useContext(CoverPictures)[game.slug];
  if (game.cover) {
    // eslint-disable-next-line @next/next/no-img-element -- already resized and compressed by our API
    return <img src={`/api/v1/covers/${game.cover}`} alt="" width={960} height={720} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  }
  if (picture) return <Image src={picture} alt="" width={960} height={720} sizes={sizes} className={`object-cover ${className}`} />;
  if (hasArt(game.slug)) return <CoverArt slug={game.slug} className={className} />;
  return <span className={`grid place-items-center bg-sky p-3 text-center font-display text-xl text-ink ${className}`}>{game.title}</span>;
}
