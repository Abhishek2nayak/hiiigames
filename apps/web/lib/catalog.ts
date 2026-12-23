export type Game = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  controls: { input: string; action: string }[];
  developer: string;
};

/** Hand-written until the database arrives with the Developer Studio. */
export const games: Game[] = [
  {
    id: "teen-dot",
    title: "Teen Dot",
    tagline: "Three dots, three heads. Don't drop one.",
    description:
      "Tap each i just as its dot lands to bounce it back up. Exact timing earns 2 points. You start with one dot; the second joins at 6 points and the third at 18.",
    controls: [
      { input: "Touch or mouse", action: "Tap the i you want to jump" },
      { input: "A, S, D", action: "Left, middle, right" },
    ],
    developer: "hiiigames",
  },
];

export const findGame = (id: string) => games.find((game) => game.id === id);
