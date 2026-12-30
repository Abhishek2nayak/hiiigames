import type { Role } from "./client.ts";

export type Details = {
  title: string; tagline: string; description: string; category: string; mobile: boolean;
  controls: { input: string; action: string }[]; cover: string | null;
};
export type Finding = { level: "error" | "warning" | "pass"; message: string };
export type GameStatus = "draft" | "live" | "unpublished" | "suspended";
export type VersionStatus = "uploading" | "waiting_for_checks" | "checking" | "failed" | "ready" | "in_review" | "changes_requested" | "rejected" | "approved";
export type Version = {
  id: string; number: number; status: VersionStatus; notes: string; /** Not known before the checks. */ bytes: number | null; fileCount: number | null;
  findings: Finding[]; createdAt: string; previewOrigin: string | null; review: string | null;
};
export type StudioGame = {
  id: string; slug: string; status: GameStatus; draft: Details; liveVersionId: string | null; pendingEdits: boolean; plays: number; likes: number; dislikes: number; versions: Version[];
  twoStep: boolean; /** A changed store page of a live game waits for a reviewer. */ pageInReview: boolean; /** Why that page was not accepted. */ pageNote: string | null; publicUrl: string | null;
  /** Only in the first answer of a visit. */ stats?: Stats;
};
export type OverviewGame = {
  id: string; slug: string; status: GameStatus; title: string; cover: string | null; plays: number; likes: number; dislikes: number; latest: { status: VersionStatus; number: number } | null;
  /** Every field of the store page is filled in. */ pageDone: boolean; pageInReview: boolean; pageNote: string | null;
};
export type Overview = {
  studio: { name: string; slug: string } | null; /** False while this person may not open a studio. */ open: boolean;
  days: { date: string; plays: number }[]; /** The 28 days before those. */ before: { plays: number }; games: OverviewGame[];
};
export type Numbers = {
  now: { accounts: number; live: number; checks: number; reviews: number; reports: number; claims: number };
  countries: { country: string; visits: number }[];
  days: { date: string; visitors: number; visits: number; mobile: number; plays: number; accounts: number }[];
};
export type TeamGame = {
  id: string; slug: string; title: string; cover: string | null; studio: string; status: GameStatus; featured: boolean; plays: number; reports: number; createdAt: string;
  version: { number: number; status: VersionStatus; createdAt: string; submittedAt: string | null } | null; problem: string | null;
};
export type Member = { email: string; name: string | null; role: Role; twoStep: boolean; joined: boolean; owner: boolean };
export type Stats = { total: { plays: number; loaded: number; mobile: number; medianSeconds: number | null; loadMs: number | null }; days: { date: string; plays: number }[] };

export const CATEGORIES = ["action", "arcade", "puzzle", "word", "sports", "strategy", "racing", "casual"];
