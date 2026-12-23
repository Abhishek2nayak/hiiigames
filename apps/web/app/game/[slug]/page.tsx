import { Smartphone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/cover";
import { GameCard } from "@/components/game-card";
import { PlayArea } from "@/components/play-area";
import { categoryName } from "@/lib/categories";
import { getGame, listGames } from "@/lib/games";
import { gameOrigin } from "@/lib/games-origin";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  return game ? { title: `${game.title}, a free ${categoryName(game.category).toLowerCase()} game`, description: `${game.tagline}. ${game.description}`.slice(0, 160), alternates: { canonical: `/game/${game.slug}` } } : {};
}

export default async function GamePage({ params }: Props) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  const all = await listGames({ limit: "30" });
  const others = all.filter((g) => g.id !== game.id).sort((a, b) => Number(b.category === game.category) - Number(a.category === game.category)).slice(0, 8);
  const plays = new Intl.NumberFormat("en-IN").format(game.plays);

  return (
    <div className="mx-auto grid max-w-[1440px] gap-x-6 gap-y-10 pt-0 sm:px-6 sm:pt-6 xl:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <PlayArea game={game} origin={gameOrigin(game.slug)} poster={<Cover game={game} className="absolute inset-0 size-full" />} />
        <div className="mt-8 grid gap-8 px-4 sm:px-0 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-xl">About {game.title}</h2>
            <p className="mt-2 max-w-prose text-base leading-[26px] whitespace-pre-line text-soft">{game.description}</p>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              <li><Link className="underline underline-offset-4 hover:text-text" href={`/category/${game.category}`}>{categoryName(game.category)}</Link></li>
              {game.mobile && <li className="flex items-center gap-1.5"><Smartphone size={16} strokeWidth={1.75} aria-hidden /> Works on phones</li>}
              {game.plays > 0 && <li className="tabular-nums">{plays} {game.plays === 1 ? "play" : "plays"}</li>}
            </ul>
          </div>
          <section>
            <h2 className="text-xl">Controls</h2>
            <dl className="mt-2">
              {game.controls.map(({ input, action }) => (
                <div key={input} className="grid grid-cols-2 gap-4 border-b border-line py-2.5"><dt className="font-medium">{input}</dt><dd className="text-soft">{action}</dd></div>
              ))}
            </dl>
          </section>
        </div>
      </div>
      <aside className="min-w-0 px-4 sm:px-0">
        <h2 className="mb-4 text-xl">Play next</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 xl:grid-cols-2">{others.map((g) => <GameCard key={g.id} game={g} />)}</div>
      </aside>
    </div>
  );
}
