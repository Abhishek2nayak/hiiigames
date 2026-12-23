import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GamePlayer } from "@/components/game-player";
import { findGame, games } from "@/lib/catalog";
import { gameOrigin } from "@/lib/games-origin";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => games.map(({ id }) => ({ slug: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = findGame((await params).slug);
  return game ? { title: game.title, description: game.description } : {};
}

export default async function GamePage({ params }: Props) {
  const game = findGame((await params).slug);
  if (!game) notFound();
  return (
    <>
      <GamePlayer title={game.title} origin={gameOrigin(game.id)} />
      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-4xl leading-tight">{game.title}</h1>
          <p className="text-muted">by {game.developer}</p>
          <p className="mt-3 max-w-prose text-lg">{game.description}</p>
        </div>
        <section>
          <h2 className="text-xl">Controls</h2>
          <dl className="mt-1">
            {game.controls.map(({ input, action }) => (
              <div key={input} className="flex justify-between gap-4 border-b border-line py-2">
                <dt className="font-semibold">{input}</dt>
                <dd className="text-right text-muted">{action}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
