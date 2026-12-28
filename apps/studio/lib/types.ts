import type { Role } from "@hiii/ui/client";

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
  id: string; slug: string; status: GameStatus; draft: Details; liveVersionId: string | null; pendingEdits: boolean; plays: number; versions: Version[];
};
export type Overview = {
  studio: { name: string; slug: string } | null;
  games: { id: string; slug: string; status: GameStatus; title: string; cover: string | null; plays: number; latest: { status: VersionStatus; number: number } | null }[];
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
