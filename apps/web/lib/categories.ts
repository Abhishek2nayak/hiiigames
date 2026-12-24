import type { ToyName } from "@hiii/ui/toys";

/** `color` fills the category's page and tile. All of them carry navy text. */
export const CATEGORIES: { id: string; name: string; heading: string; toy: ToyName; color: string }[] = [
  { id: "action", name: "Action", heading: "Action games", toy: "flame", color: "#ff8a5c" },
  { id: "arcade", name: "Arcade", heading: "Arcade games", toy: "joystick", color: "#4fd2f5" },
  { id: "puzzle", name: "Puzzle", heading: "Puzzle games", toy: "puzzle", color: "#ffd23f" },
  { id: "word", name: "Word", heading: "Word games", toy: "word", color: "#5fe0b7" },
  { id: "sports", name: "Sports", heading: "Sports and board games", toy: "strike", color: "#b4ea3f" },
  { id: "strategy", name: "Strategy", heading: "Strategy and management games", toy: "crown", color: "#8db4ff" },
  { id: "racing", name: "Racing", heading: "Racing games", toy: "car", color: "#ffb52e" },
  { id: "casual", name: "Casual", heading: "Casual games", toy: "balloon", color: "#ff9dbf" },
];
export const findCategory = (id: string) => CATEGORIES.find((c) => c.id === id);
export const categoryName = (id: string) => findCategory(id)?.name ?? id;
