import type { ReactNode } from "react";
import { Link } from "react-router";
import { Arena } from "@/components/arena";
import { Catalogue } from "@/components/catalogue";
import { CategoryWall } from "@/components/category-wall";
import { ContinuePlaying } from "@/components/continue-playing";
import { Doors } from "@/components/doors";
import { GameGrid, TopFive } from "@/components/game-card";
import { Head } from "@/components/head";
import { Picture } from "@/components/picture";
import { Surprise } from "@/components/surprise";
import { listGames } from "@/lib/games.server";
import { tint } from "@/lib/tint";
import type { Route } from "./+types/home";
import { GUEST_MODE } from "@/lib/features";

export async function loader() {
  const [popular, fresh] = await Promise.all([listGames(), listGames({ sort: "new", limit: "30" })]);
  return { popular, fresh };
}

const Section = ({ id, title, children }: { id?: string; title: string; children: ReactNode }) => <section id={id}><h2 className="section-title mb-6 sm:mb-8">{title}</h2>{children}</section>;

export default function Home({ loaderData: { popular, fresh } }: Route.ComponentProps) {
  // What our reviewers picked comes first, the most played fill the rest of the ring.
  const ring = [...popular].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 8);
  const most = [...popular].sort((a, b) => b.plays - a.plays).slice(0, 5);
  const fromStudios = fresh.filter((g) => g.studio.slug !== "hiiigames").slice(0, 6);

  return (
    <>
      <Head path="/" />
      <h1 className="sr-only">Free games in your browser</h1>
      {ring.length > 0 && <Arena games={ring} />}
      <div className="mx-auto max-w-[1600px] space-y-16 px-4 pt-10 sm:space-y-24 sm:px-8 sm:pt-14">
        <ContinuePlaying />
        {most.length > 0 && <Section id="most-played" title="Most played"><TopFive games={most} /></Section>}
        {fresh.length > 0 && <Section id="latest" title="Latest games"><Doors games={fresh.slice(0, 5)} /></Section>}
        <Section title="Choose your lane"><CategoryWall /></Section>
        {popular.length ? <Catalogue games={popular.slice(0, 60)} /> : <p className="text-soft">No games are live right now. Check back soon.</p>}
        {fromStudios.length > 0 && <Section title="New from developers"><GameGrid games={fromStudios} /></Section>}
        <div className={`grid gap-3 sm:gap-6 ${GUEST_MODE ? "" : "lg:grid-cols-[1.65fr_1fr]"}`}>
          <section className="kind relative min-h-80" style={tint("#ffc21a")}>
            <div className="frame size-full"><div className="frame-in kind-in relative flex size-full min-h-80 flex-col items-start justify-between gap-8 p-6 sm:p-10">
              <div>
                <h2 className="poster max-w-md text-6xl sm:text-8xl">Can't decide?</h2>
                <p className="mt-4 max-w-72 text-lg leading-7 font-medium">Roll the ball and we open a game for you.</p>
              </div>
              <Surprise className="play-key flex h-15 items-center gap-3 px-10 text-xl" label="Roll" />
              <Picture name="welcome" className="absolute right-2 bottom-0 -z-1 w-[56%] max-w-[460px] max-sm:-right-10 max-sm:w-[66%]" />
            </div></div>
          </section>
          {!GUEST_MODE && <section className="kind min-h-80" style={tint("#12b5e5")}>
            <div className="frame size-full"><div className="frame-in kind-in relative flex size-full min-h-80 flex-col items-start justify-between gap-8 p-6 sm:p-10">
              <div>
                <h2 className="poster text-5xl">Made a game?</h2>
                <p className="mt-4 text-soft">Drop in a ZIP and test it in private. A person reviews it and always tells you why. The game stays yours.</p>
              </div>
              <Link to="/developers" className="btn btn-large">How it works</Link>
              <Picture name="developers" toy="box" className="absolute right-4 bottom-3 -z-1 size-36 sm:size-52 lg:size-44 xl:size-52" />
            </div></div>
          </section>}
        </div>
      </div>
    </>
  );
}
