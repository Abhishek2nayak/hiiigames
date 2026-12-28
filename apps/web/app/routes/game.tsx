import { Download, Play, Smartphone, Timer } from "lucide-react";
import { data, Link } from "react-router";
import { Cover } from "@/components/cover";
import { GameCard } from "@/components/game-card";
import { Head } from "@/components/head";
import { PlayArea } from "@/components/play-area";
import { categoryName } from "@/lib/categories";
import { gameOrigin } from "@/lib/env.server";
import { count, megabytes, seconds } from "@/lib/format";
import { getGame, listGames } from "@/lib/games.server";
import { gameTint } from "@/lib/tint";
import type { Route } from "./+types/game";

export async function loader({ params }: Route.LoaderArgs) {
  const [game, all] = await Promise.all([getGame(params.slug), listGames({ limit: "30" })]);
  if (!game) throw data(null, { status: 404 });
  const others = all.filter((g) => g.id !== game.id).sort((a, b) => Number(b.category === game.category) - Number(a.category === game.category)).slice(0, 8);
  return { game, others, origin: gameOrigin(game.slug) };
}

export default function GamePage({ loaderData: { game, others, origin } }: Route.ComponentProps) {
  const { phone, computer } = game.loadMs ?? { phone: null, computer: null };
  const icon = { size: 18, strokeWidth: 2.25, "aria-hidden": true } as const;

  return (
        <div className="wash-low -mt-18 lg:-mt-22 pt-18 lg:pt-22" style={gameTint(game)}>
    <div className="mx-auto grid max-w-[1640px] gap-x-6 gap-y-10 px-3 pt-4 sm:px-6 sm:pt-6 xl:grid-cols-[1fr_360px]">
      <Head title={`${game.title}, a free ${categoryName(game.category).toLowerCase()} game`} description={`${game.tagline}. ${game.description}`.slice(0, 160)} path={`/game/${game.slug}`} />
      <div className="min-w-0">
        {/* A new one for each game, so nothing of the last game stays. */}
        <PlayArea key={game.id} game={game} origin={origin} 
          poster={<><Cover game={game} first className="absolute inset-0 size-full scale-110 blur-2xl" /><span className="absolute inset-0 bg-ink/35" /></>}
          intro={<><Cover game={game} first className="aspect-[4/3] w-60 rounded-2xl shadow-[0_20px_50px_-10px_rgb(0_0_0/0.8)] sm:w-[400px]" /><span className="poster text-6xl text-white sm:text-7xl">{game.title}</span></>} />
        <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div className="panel">
            <h2 className="text-2xl">About {game.title}</h2>
            <p className="mt-2 max-w-prose text-base leading-7 whitespace-pre-line text-soft">{game.description}</p>
            <ul className="mt-5 flex flex-wrap gap-2 [&_li]:flex [&_li]:min-h-9 [&_li]:items-center [&_li]:gap-2 [&_li]:rounded-lg [&_li]:bg-raised [&_li]:px-3 [&_li]:text-[15px] [&_li]:font-medium">
              <li><Link className="underline underline-offset-4" to={`/category/${game.category}`}>{categoryName(game.category)}</Link></li>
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-2">{others.map((g) => <GameCard key={g.id} game={g} small />)}</div>
      </aside>
    </div>
    </div>
  );
}
