import { Download, Play, Smartphone, Timer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/cover";
import { GameCard } from "@/components/game-card";
import { PlayArea } from "@/components/play-area";
import { categoryName } from "@/lib/categories";
import { count, megabytes, seconds } from "@/lib/format";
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
  const { phone, computer } = game.loadMs ?? { phone: null, computer: null };
  const icon = { size: 18, strokeWidth: 2.25, "aria-hidden": true } as const;

  return (
    <div className="mx-auto grid max-w-[1240px] gap-x-6 gap-y-10 px-3 pt-4 sm:px-6 sm:pt-6 xl:grid-cols-[1fr_270px]">
      <div className="min-w-0">
        <PlayArea game={game} origin={gameOrigin(game.slug)} poster={<Cover game={game} className="absolute inset-0 size-full" />} />
        <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div className="panel">
            <h2 className="text-2xl">About {game.title}</h2>
            <p className="mt-2 max-w-prose text-base leading-7 whitespace-pre-line text-soft">{game.description}</p>
            <ul className="mt-5 flex flex-wrap gap-2 [&_li]:flex [&_li]:min-h-9 [&_li]:items-center [&_li]:gap-2 [&_li]:rounded-xl [&_li]:bg-raised [&_li]:px-3 [&_li]:text-[15px] [&_li]:font-medium">
              <li><Link className="underline underline-offset-4" href={`/category/${game.category}`}>{categoryName(game.category)}</Link></li>
              {game.mobile && <li><Smartphone {...icon} />Works on phones</li>}
              {game.bytes ? <li className="tabular-nums"><Download {...icon} />{megabytes(game.bytes)}</li> : null}
              {phone !== null && <li className="tabular-nums"><Timer {...icon} />Opens in {seconds(phone)} on phones</li>}
              {computer !== null && <li className="tabular-nums"><Timer {...icon} />Opens in {seconds(computer)} on computers</li>}
              {game.plays > 0 && <li className="tabular-nums"><Play {...icon} />{count(game.plays)} {game.plays === 1 ? "play" : "plays"}</li>}
            </ul>
          </div>
          <section className="panel">
            <h2 className="text-2xl">Controls</h2>
            <dl className="mt-2">
              {game.controls.map(({ input, action }) => (
                <div key={input} className="grid grid-cols-2 gap-4 border-b border-line py-2.5"><dt className="font-semibold">{input}</dt><dd className="text-soft">{action}</dd></div>
              ))}
            </dl>
          </section>
        </div>
      </div>
      <aside className="min-w-0">
        <h2 className="mb-4 text-2xl">Play next</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2">{others.map((g) => <GameCard key={g.id} game={g} />)}</div>
      </aside>
    </div>
  );
}
