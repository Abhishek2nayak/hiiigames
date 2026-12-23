import Link from "next/link";
import { Trio } from "@/components/trio";
import { games } from "@/lib/catalog";

export default function Home() {
  const game = games[0]!;
  return (
    <>
      <Link
        href={`/game/${game.id}`}
        className="group grid overflow-hidden rounded-3xl bg-ink text-white md:min-h-[27rem] md:grid-cols-[1fr_1.1fr]"
      >
        <div className="order-2 flex flex-col items-start justify-center p-6 sm:p-10">
          <h1 className="text-5xl leading-none sm:text-7xl">{game.title}</h1>
          <p className="mt-3 text-lg text-[#c9d1e6]">{game.tagline}</p>
          <span className="btn mt-7">Play now</span>
        </div>
        <div className="order-1 flex items-end justify-center px-8 pt-10 md:order-2">
          <Trio lifts={[62, 18, 96]} className="max-h-96 w-full max-w-sm md:translate-y-3" />
        </div>
      </Link>

      <section className="mt-12 max-w-xl">
        <h2 className="text-2xl">Do you make games?</h2>
        <p className="mt-1 text-lg text-muted">
          We are building a place for developers to publish browser games and keep the rights to
          them. Uploads are not open yet.
        </p>
      </section>
    </>
  );
}
