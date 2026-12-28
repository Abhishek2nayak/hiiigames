import { findCategory } from "./categories.ts";

/** The colour a game brings with it. Ours are taken from their covers, others get their category's. */
const OURS: Record<string, string> = {
  "lane-rush": "#2b7bff", "snake-snack": "#62bd22", "five-letters": "#14b4ea", "block-party": "#e8429c",
  "kite-fight": "#ff6a35", carrom: "#e79a3c", "tea-stop": "#17ad98", "three-dots": "#ffc21a",
};
export const tint = (color: string) => ({ "--tint": color }) as React.CSSProperties;
export const gameTint = (game: { slug: string; category: string }) => tint(OURS[game.slug] ?? findCategory(game.category)?.color ?? "#2b7bff");
