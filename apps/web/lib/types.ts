export type Game = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  mobile: boolean;
  controls: { input: string; action: string }[];
  cover: string | null;
  featured: boolean;
  plays: number;
  votes: number;
  /** Percent of players who liked it, or null while there are too few votes. */
  rating: number | null;
  /** Size of the unpacked game, and how fast it opens for real players. Only on the game page. */
  bytes?: number | null;
  loadMs?: { phone: number | null; computer: number | null };
  studio: { slug: string; name: string };
};
