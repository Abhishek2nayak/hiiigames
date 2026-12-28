import type { ToyName } from "@hiii/ui/toys";
import { Link } from "react-router";
import { BowlingLane } from "@/components/bowling-lane";
import { CategoryRow } from "@/components/category-row";
import { ContinuePlaying } from "@/components/continue-playing";
import { GameGrid } from "@/components/game-card";
import { Head } from "@/components/head";
import { Picture } from "@/components/picture";
import { Surprise } from "@/components/surprise";
import { listGames } from "@/lib/games.server";
import type { Route } from "./+types/home";
import { GUEST_MODE } from "@/lib/features";

const promises: { name: string; toy: ToyName; color: string; title: string; text: string }[] = [
  { name: "promise-ads", toy: "shield", color: "#ffd23f", title: "No ad before you play", text: "Press Play and the game opens. Nothing sits in between, and nothing cuts into your round." },
  { name: "promise-saves", toy: "bag", color: "#ff9dbf", title: GUEST_MODE ? "Pick up where you left off" : "Your progress comes along", text: GUEST_MODE ? "Games that support saves keep your progress in this browser. Come back on the same device to keep playing." : "Start as a guest. Sign in later and your saves move to your account, ready on any device." },
  { name: "promise-speed", toy: "watch", color: "#5fe0b7", title: GUEST_MODE ? "A quick break, anywhere" : "Know before you load", text: GUEST_MODE ? "Play on your phone or computer. Read the controls, press Play, and try something new." : "Every game shows how big it is, and how fast it really opens once enough people have played." },
];

export async function loader() {
  const [popular, fresh] = await Promise.all([listGames(), listGames({ sort: "new", limit: "30" })]);
  return { popular, fresh };
}

export default function Home({ loaderData: { popular, fresh } }: Route.ComponentProps) {
  // One large card and six small ones fill the rows on every screen size.
  const top = popular.slice(0, 7);
  const picked = popular.filter((g) => g.featured).slice(0, 5);
  const fromStudios = fresh.filter((g) => g.studio.slug !== "hiiigames").slice(0, 10);

  return (
    <>
      <Head path="/" />
      <section className="rays -mt-[76px] bg-[#4fd2f5] pt-[76px]" style={{ "--rays-y": "68%" } as React.CSSProperties}>
        <div className="mx-auto grid max-w-[1240px] items-center gap-x-6 px-4 pt-7 pb-8 sm:px-6 lg:grid-cols-[1fr_1.12fr] lg:pt-4 lg:pb-10">
          <div className="max-lg:text-center">
            <h1 className="sticker pop-in text-[clamp(46px,7vw,92px)] leading-[1.02]">Tap a game and you're in</h1>
            <p className="mx-auto mt-5 max-w-md text-lg leading-7 font-medium sm:text-xl lg:mx-0">Free, right in your browser. No download, no sign-up, and no ad before you play.</p>
            <div className="mt-6 flex flex-wrap gap-3 max-lg:justify-center"><Surprise className="btn btn-primary btn-large" /><Link to="/search" className="btn btn-large">See all games</Link></div>
          </div>
          <BowlingLane />
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-4 pt-3 sm:px-6">
        <CategoryRow />
        <ContinuePlaying />
        {picked.length > 0 && <section className="mt-10"><h2 className="mb-4 text-3xl sm:text-4xl">Picked by us</h2><GameGrid games={picked} /></section>}
      </div>
      <section className="rays mt-10 bg-sun py-10 sm:py-14" style={{ "--rays": "rgb(255 255 255 / 0.26)", "--rays-y": "20%" } as React.CSSProperties}>
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="mb-8 flex items-center gap-4"><Picture name="trophy" toy="trophy" className="size-16 sm:size-24" /><h2 className="sticker text-4xl sm:text-6xl">Most played</h2></div>
          {top.length ? <GameGrid games={top} ranked lead={top.length > 5} /> : <p className="font-medium">No games are live right now. Check back soon.</p>}
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {fromStudios.length > 0 && <section className="mt-14"><h2 className="mb-4 text-3xl sm:text-4xl">New from developers</h2><GameGrid games={fromStudios} /></section>}
        {popular.length > top.length && <section className="mt-14"><h2 className="mb-4 text-3xl sm:text-4xl">All games</h2><GameGrid games={popular.slice(0, 40)} wide /></section>}
        <section className="mt-14 grid gap-4 md:grid-cols-3">
          {promises.map((p) => (
            <div key={p.name} className="rise rounded-[30px] p-6 shadow-[inset_0_4px_0_rgb(255_255_255/0.4),0_6px_0_rgb(16_34_90/0.14)] max-md:grid max-md:grid-cols-[96px_1fr] max-md:items-center max-md:gap-4" style={{ backgroundColor: p.color }}>
              <Picture name={p.name} toy={p.toy} className="size-24 md:size-32" />
              <div><h2 className="text-2xl md:mt-3 md:text-[28px] md:leading-8">{p.title}</h2><p className="mt-1.5 leading-6 font-medium">{p.text}</p></div>
            </div>
          ))}
        </section>
      </div>
      <section className="mx-auto mt-14 max-w-[1240px] px-3 sm:px-6">
        <div className="rays grid items-center gap-6 rounded-[36px] bg-lime p-6 sm:p-12 lg:grid-cols-[1.3fr_1fr]" style={{ "--rays-y": "50%" } as React.CSSProperties}>
          <div>
            <h2 className="sticker text-4xl leading-[1.08] sm:text-6xl">{GUEST_MODE ? "Eight games. One more round?" : "Made a game? Put it here"}</h2>
            <p className="mt-4 max-w-lg text-lg leading-7 font-medium">{GUEST_MODE ? "A little collection of games made by hiiigames. Race down a lane, serve some tea, clear a board, or try your luck with a kite." : "Drop in a ZIP and play it on our site a moment later. A person reviews it and always tells you why. It stays yours, and you can publish it anywhere else too."}</p>
            <Link to={GUEST_MODE ? "/search" : "/developers"} className="btn btn-primary btn-large mt-6">{GUEST_MODE ? "Find your next game" : "How it works"}</Link>
          </div>
          <Picture name="developers" className="mx-auto aspect-square w-full max-w-80" toy="box" />
        </div>
      </section>
    </>
  );
}
