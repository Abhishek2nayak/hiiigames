import { data, Link } from "react-router";
import { Head } from "@/components/head";
import { Listing } from "@/components/listing";
import { findCategory } from "@/lib/categories";
import { listGames } from "@/lib/games.server";
import type { Route } from "./+types/category";

export async function loader({ params }: Route.LoaderArgs) {
  const category = findCategory(params.category);
  if (!category) throw data(null, { status: 404 });
  const [games, popular] = await Promise.all([listGames({ category: category.id, limit: "60" }), listGames()]);
  return { category, games, popular };
}

export default function CategoryPage({ loaderData: { category, games, popular } }: Route.ComponentProps) {
  const more = games.length < 5 ? popular.filter((g) => g.category !== category.id).slice(0, 10) : [];
  return (
    <><Head title={category.heading} description={`Free ${category.heading.toLowerCase()} that open in your browser.`} path={`/category/${category.id}`} /><Listing title={category.heading} color={category.color} picture={`cat-${category.id}`} toy={category.toy} active={category.id} games={games} more={more} empty={<>
      <h2 className="text-2xl">No games here yet</h2>
      <p className="mt-1 text-soft">If you have made one that fits, it could be the first.</p>
      <Link to="/developers" className="btn btn-primary mt-4">How publishing works</Link>
    </>} /></>
  );
}
