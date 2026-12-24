import { data } from "react-router";
import { Head } from "@/components/head";
import { Listing } from "@/components/listing";
import { listGames } from "@/lib/games.server";
import type { Route } from "./+types/studio";

export async function loader({ params }: Route.LoaderArgs) {
  const games = await listGames({ studio: params.slug.slice(0, 60), limit: "60" });
  if (!games[0]) throw data(null, { status: 404 });
  return { games, studio: games[0].studio };
}

export default function StudioPage({ loaderData: { games, studio } }: Route.ComponentProps) {
  return <><Head title={`Games by ${studio.name}`} path={`/studio/${studio.slug}`} /><Listing title={studio.name} note={`${games.length} ${games.length === 1 ? "game" : "games"}`} games={games} color="#b4ea3f" picture="trophy" toy="trophy" empty={null} /></>;
}
