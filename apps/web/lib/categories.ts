import { Blocks, Car, Dices, Footprints, Joystick, type LucideIcon, Sparkle, Trophy, WholeWord } from "lucide-react";

export const CATEGORIES: { id: string; name: string; heading: string; Icon: LucideIcon }[] = [
  { id: "action", name: "Action", heading: "Action games", Icon: Footprints },
  { id: "arcade", name: "Arcade", heading: "Arcade games", Icon: Joystick },
  { id: "puzzle", name: "Puzzle", heading: "Puzzle games", Icon: Blocks },
  { id: "word", name: "Word", heading: "Word games", Icon: WholeWord },
  { id: "sports", name: "Sports", heading: "Sports and board games", Icon: Trophy },
  { id: "strategy", name: "Strategy", heading: "Strategy and management games", Icon: Dices },
  { id: "racing", name: "Racing", heading: "Racing games", Icon: Car },
  { id: "casual", name: "Casual", heading: "Casual games", Icon: Sparkle },
];
export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;
