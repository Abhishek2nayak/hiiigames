import { Link } from "react-router";
import { Head } from "@/components/head";
import { Listing } from "@/components/listing";
import { listGames } from "@/lib/games.server";
import type { Route } from "./+types/search";

export async function loader({ url }: Route.LoaderArgs) {
  const query = url.searchParams.get("q")?.trim().slice(0, 60) ?? "";
  return { query, games: await listGames(query ? { q: query, limit: "60" } : { limit: "60" }) };
}

export default function SearchPage({ loaderData: { query, games } }: Route.ComponentProps) {
  return (
    <><Head title="Search" hidden /><Listing title={query ? `Results for "${query}"` : "All games"} games={games} empty={<>
      <h2 className="text-2xl">No game matches that</h2>
      <p className="mt-1 text-soft">Try a shorter word, or a category like puzzle.</p>
      <Link to="/search" className="btn btn-primary mt-4">See all games</Link>
    </>} /></>
  );
}
