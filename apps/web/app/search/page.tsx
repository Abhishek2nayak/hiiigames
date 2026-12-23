import type { Metadata } from "next";
import Link from "next/link";
import { Listing } from "@/components/listing";
import { listGames } from "@/lib/games";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 60) ?? "";
  const games = await listGames(query ? { q: query, limit: "60" } : { limit: "60" });
  return (
    <Listing title={query ? `Results for "${query}"` : "All games"} games={games} empty={<>
      <p>No game matches that. Try a shorter word, or a category like puzzle.</p>
      <Link href="/search" className="btn mt-4">See all games</Link>
    </>} />
  );
}
