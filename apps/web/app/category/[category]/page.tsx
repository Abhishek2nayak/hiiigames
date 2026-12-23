import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { CATEGORIES } from "@/lib/categories";
import { listGames } from "@/lib/games";

type Props = { params: Promise<{ category: string }> };
const find = async (params: Props["params"]) => {
  const { category } = await params;
  return CATEGORIES.find((c) => c.id === category);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await find(params);
  return category ? { title: category.heading, description: `Free ${category.heading.toLowerCase()} that open in your browser.`, alternates: { canonical: `/category/${category.id}` } } : {};
}
export default async function CategoryPage({ params }: Props) {
  const category = await find(params);
  if (!category) notFound();
  const games = await listGames({ category: category.id, limit: "60" });
  return (
    <Listing title={category.heading} games={games} empty={<>
      <p>Nobody has opened a door here yet. If you have a game that fits, it could be the first.</p>
      <Link href="/developers" className="btn mt-4">How publishing works</Link>
    </>} />
  );
}
