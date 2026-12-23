import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { findCategory } from "@/lib/categories";
import { listGames } from "@/lib/games";

type Props = { params: Promise<{ category: string }> };
const find = async (params: Props["params"]) => findCategory((await params).category);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await find(params);
  return category ? { title: category.heading, description: `Free ${category.heading.toLowerCase()} that open in your browser.`, alternates: { canonical: `/category/${category.id}` } } : {};
}
export default async function CategoryPage({ params }: Props) {
  const category = await find(params);
  if (!category) notFound();
  const [games, popular] = await Promise.all([listGames({ category: category.id, limit: "60" }), listGames()]);
  const more = games.length < 5 ? popular.filter((g) => g.category !== category.id).slice(0, 10) : [];
  return (
    <Listing title={category.heading} color={category.color} picture={`cat-${category.id}`} toy={category.toy} active={category.id} games={games} more={more} empty={<>
      <h2 className="text-2xl">No games here yet</h2>
      <p className="mt-1 text-soft">If you have made one that fits, it could be the first.</p>
      <Link href="/developers" className="btn btn-primary mt-4">How publishing works</Link>
    </>} />
  );
}
