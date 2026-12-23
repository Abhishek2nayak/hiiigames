import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { listGames } from "@/lib/games";

type Props = { params: Promise<{ slug: string }> };
const load = async (params: Props["params"]) => listGames({ studio: (await params).slug.slice(0, 60), limit: "60" });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [game] = await load(params);
  return game ? { title: `Games by ${game.studio.name}` } : {};
}
export default async function StudioPage({ params }: Props) {
  const games = await load(params);
  if (!games[0]) notFound();
  return <Listing title={games[0].studio.name} note={`${games.length} ${games.length === 1 ? "game" : "games"}`} games={games} color="#b4ea3f" picture="trophy" toy="trophy" empty={null} />;
}
