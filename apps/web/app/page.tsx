import Link from "next/link";
import { Street, hasArt } from "@/components/art";
import { ContinuePlaying } from "@/components/continue-playing";
import { GameGrid } from "@/components/game-card";
import { RandomDoor } from "@/components/random-door";
import { StreetScroll } from "@/components/street-scroll";
import { listGames } from "@/lib/games";

export default async function Home() {
  const [popular, fresh] = await Promise.all([listGames(), listGames({ sort: "new", limit: "30" })]);
  const live = new Set(popular.map((g) => g.slug));
  const fromStudios = fresh.filter((g) => !hasArt(g.slug)).slice(0, 10);
  // Chosen on the review page. Until someone picks one, Carrom.
  const featured = popular.find((g) => g.featured) ?? popular.find((g) => g.slug === "carrom") ?? popular[0];
  const ordered = featured ? [featured, ...popular.filter((g) => g !== featured)] : [];

  return (
    <>
      <section className="relative overflow-hidden bg-[#18213f]">
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:pt-14">
          <h1 className="max-w-xl text-[40px] leading-[1.05] sm:text-[60px] lg:max-w-none lg:text-[48px] xl:text-[60px]">Every door on this street is a game</h1>
          <p className="mt-4 max-w-md text-lg leading-7 text-[#c9d0e6]">Tap a sign and it opens right here, free, with no download and no login</p>
          <div className="mt-6 lg:pointer-events-auto lg:w-fit"><RandomDoor slugs={[...live]} /></div>
        </div>
        <StreetScroll>
          <Street live={live} className="block h-[430px] w-[1110px] max-w-none lg:h-[min(calc(100svh-108px),760px)] lg:min-h-[600px] lg:w-full" />
        </StreetScroll>
      </section>
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <ContinuePlaying />
        {fromStudios.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-2xl">New from developers</h2>
            <GameGrid games={fromStudios} />
          </section>
        )}
        <section className="mt-12">
          <h2 className="mb-4 text-2xl">All games</h2>
          {ordered.length ? <GameGrid games={ordered} lead={ordered.length > 5} /> : <p className="text-soft">No games are live right now. Check back soon.</p>}
        </section>
        <section className="mt-16 grid items-center gap-8 overflow-hidden rounded-card border border-line bg-card p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h2 className="text-3xl leading-tight sm:text-4xl">Open your own door on the street</h2>
            <p className="mt-3 max-w-md text-soft">Upload a browser game as a ZIP. A person reviews it, tells you why if it is not ready, and it goes live at its own address. The rights stay yours.</p>
            <Link href="/developers" className="btn btn-large mt-6">How publishing works</Link>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-line bg-page p-5 font-mono text-[13px] leading-6 text-soft"><code>
            <span className="text-muted">{"// The whole integration\n"}</span>
            {"await "}<span className="text-text">Hiii.init</span>{"();\n"}
            <span className="text-text">Hiii.gameplayStart</span>{"();\n\n"}
            <span className="text-muted">{"// Saves follow the player to every device\n"}</span>
            {"await "}<span className="text-text">Hiii.storage.set</span>{"("}<span className="text-sun">{'"level"'}</span>{", 7);"}
          </code></pre>
        </section>
      </div>
    </>
  );
}
