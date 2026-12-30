import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Milliseconds, so two things in the same second keep their order. */
const time = (name: string) => integer(name, { mode: "timestamp_ms" });
const now = sql`(cast(unixepoch('subsec') * 1000 as integer))`;
const createdAt = () => time("created_at").notNull().default(now);
const boolean = (name: string) => integer(name, { mode: "boolean" });
const json = (name: string) => text(name, { mode: "json" });
const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());

// ---- Accounts. Column set required by Better Auth, plus `role` and `adult`.

/** From nothing to everything. A viewer sees the numbers and the games, a reviewer also decides about games, an admin also runs the team. */
export const ROLES = ["player", "viewer", "reviewer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: time("updated_at").notNull().default(now),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  role: text("role", { enum: ROLES }).notNull().default("player"),
  adult: boolean("adult").notNull(),
});

const userId = () => text("user_id").notNull().references(() => user.id, { onDelete: "cascade" });

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: time("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().default(now),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: userId(),
  },
  (t) => [index("session_user_id").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().default(now),
  },
  (t) => [index("account_user_id").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().default(now),
  },
  (t) => [index("verification_identifier").on(t.identifier)],
);

export const twoFactor = sqliteTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: userId(),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: time("locked_until"),
  },
  (t) => [index("two_factor_user_id").on(t.userId)],
);

// ---- Developers and games

export const studios = sqliteTable("studios", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /** One studio per account for now. A studio with games keeps its owner account alive. */
  ownerId: text("owner_id").unique().references(() => user.id, { onDelete: "restrict" }),
  agreedAt: time("agreed_at").notNull(),
  createdAt: createdAt(),
});

export const CATEGORIES = ["action", "arcade", "puzzle", "word", "sports", "strategy", "racing", "casual"] as const;

export type GameDetails = {
  title: string;
  tagline: string;
  description: string;
  category: (typeof CATEGORIES)[number];
  mobile: boolean;
  controls: { input: string; action: string }[];
  cover: string | null;
};

export type Typical = { phoneMs: number | null; computerMs: number | null; loadMs: number | null; seconds: number | null };

export const games = sqliteTable(
  "games",
  {
    id: id(),
    /** Also the game's subdomain, where players' saves live. Never changes. */
    slug: text("slug").notNull().unique(),
    studioId: text("studio_id").notNull().references(() => studios.id),
    status: text("status", { enum: ["draft", "live", "unpublished", "suspended"] }).notNull().default("draft"),
    /** What the developer is editing. */
    draft: json("draft").$type<GameDetails>().notNull(),
    /** What players see. Only a review copies `draft` here, so a live page cannot be changed unseen. */
    published: json("published").$type<GameDetails>(),
    /** Set while a changed store page of a live game waits for a reviewer, without a new version. */
    detailsSubmittedAt: time("details_submitted_at"),
    /** Why the last change of the store page was not accepted. */
    detailsNote: text("details_note"),
    liveVersionId: text("live_version_id"),
    /** Set together with a change of status or version, until the games Worker's own record says the same. */
    releasePending: boolean("release_pending").notNull().default(false),
    featured: boolean("featured").notNull().default(false),
    plays: integer("plays").notNull().default(0),
    likes: integer("likes").notNull().default(0),
    dislikes: integer("dislikes").notNull().default(0),
    /** Medians of the last 28 days, worked out once a night instead of on every visit. */
    typical: json("typical").$type<Typical>(),
    publishedAt: time("published_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("games_studio_id").on(t.studioId),
    index("games_live_popular").on(sql`${t.plays} desc`, t.id).where(sql`${t.status} = 'live'`),
    index("games_live_new").on(sql`${t.publishedAt} desc`, t.id).where(sql`${t.status} = 'live'`),
  ],
);

export type Finding = { level: "error" | "warning" | "pass"; message: string };

export const versions = sqliteTable(
  "game_versions",
  {
    id: id(),
    gameId: text("game_id").notNull().references(() => games.id),
    number: integer("number").notNull(),
    status: text("status", {
      enum: ["uploading", "waiting_for_checks", "checking", "failed", "ready", "in_review", "changes_requested", "rejected", "approved"],
    }).notNull(),
    notes: text("notes").notNull().default(""),
    /** Unguessable subdomain for testing before approval. */
    previewId: text("preview_id").notNull().unique(),
    /** Over every file name and its checksum in R2. Compared again on approval, so what was reviewed is what goes live. Null when there are no files. */
    filesHash: text("files_hash"),
    bytes: integer("bytes"),
    fileCount: integer("file_count"),
    findings: json("findings").$type<Finding[]>().notNull().default([]),
    submittedAt: time("submitted_at"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("game_versions_game_id_number").on(t.gameId, t.number),
    uniqueIndex("one_review_per_game").on(t.gameId).where(sql`${t.status} = 'in_review'`),
    index("game_versions_status_submitted_at").on(t.status, t.submittedAt),
  ],
);

/** One row per ZIP that still has to be checked. It goes away with the result, so what is in here is the queue. */
export const jobs = sqliteTable("jobs", {
  versionId: text("version_id").primaryKey().references(() => versions.id, { onDelete: "cascade" }),
  /** The secret of whoever has the job now. A new one per try, so a processor that was given up on can change nothing. */
  token: text("token"),
  worker: text("worker"),
  /** Until then nobody else may take it. Null or past means it is free. */
  leaseUntil: time("lease_until"),
  attempts: integer("attempts").notNull().default(0),
  stage: text("stage").notNull().default("waiting"),
  lastError: text("last_error"),
  createdAt: createdAt(),
});

export const reviews = sqliteTable(
  "reviews",
  {
    id: id(),
    versionId: text("version_id").notNull().references(() => versions.id),
    reviewerId: text("reviewer_id").references(() => user.id, { onDelete: "set null" }),
    decision: text("decision", { enum: ["approved", "changes_requested", "rejected"] }).notNull(),
    note: text("note").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("reviews_version_id").on(t.versionId)],
);

// ---- Players

const gameId = () => text("game_id").notNull().references(() => games.id, { onDelete: "cascade" });

export const plays = sqliteTable(
  "plays",
  {
    id: id(),
    gameId: gameId(),
    /** Null for guests, about whom nothing else is stored. */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    mobile: boolean("mobile").notNull(),
    loaded: boolean("loaded").notNull().default(false),
    seconds: integer("seconds").notNull().default(0),
    /** From pressing Play until the game said it was ready. */
    loadMs: integer("load_ms"),
    createdAt: createdAt(),
  },
  // Guests are most of the plays, and every index entry costs one of the day's writes.
  (t) => [index("plays_game_id_created_at").on(t.gameId, t.createdAt), index("plays_of_user").on(t.userId, t.createdAt).where(sql`${t.userId} is not null`)],
);

/** Finished days, one row per game. These stay after the single plays are gone. */
export const playDays = sqliteTable(
  "play_days",
  {
    gameId: gameId(),
    day: text("day").notNull(),
    plays: integer("plays").notNull(),
    loaded: integer("loaded").notNull(),
    mobile: integer("mobile").notNull(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.day] })],
);

export const ratings = sqliteTable(
  "ratings",
  { userId: userId(), gameId: gameId(), value: integer("value").notNull(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] })],
);

export const favourites = sqliteTable(
  "favourites",
  { userId: userId(), gameId: gameId(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] })],
);

export const saves = sqliteTable(
  "game_saves",
  {
    userId: userId(),
    gameId: gameId(),
    data: json("data").$type<Record<string, unknown>>().notNull(),
    updatedAt: time("updated_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] })],
);

export const reports = sqliteTable(
  "reports",
  {
    id: id(),
    gameId: gameId(),
    reason: text("reason", { enum: ["broken", "inappropriate", "copyright", "privacy", "other"] }).notNull(),
    details: text("details").notNull().default(""),
    resolvedAt: time("resolved_at"),
    createdAt: createdAt(),
  },
  (t) => [index("reports_resolved_at_created_at").on(t.resolvedAt, t.createdAt)],
);

/** Someone says a game uses their work without permission. Kept after the decision, as a record of it. */
export const takedowns = sqliteTable(
  "takedowns",
  {
    id: id(),
    gameId: gameId(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    /** What was copied and where the original is, in their words. */
    work: text("work").notNull(),
    decision: text("decision", { enum: ["accepted", "refused"] }),
    note: text("note").notNull().default(""),
    decidedAt: time("decided_at"),
    createdAt: createdAt(),
  },
  (t) => [index("takedowns_decided_at_created_at").on(t.decidedAt, t.createdAt), index("takedowns_game_id").on(t.gameId)],
);

/** People who were added to the team before they had an account. The row goes away when they sign up. */
export const invites = sqliteTable("invites", {
  email: text("email").primaryKey(),
  role: text("role", { enum: ROLES }).notNull(),
  createdAt: createdAt(),
});

/** Only sums, nothing about a single visitor. A browser counts as one visitor per day. */
export const visitDays = sqliteTable(
  "visit_days",
  {
    day: text("day").notNull(),
    /** Two letters, or empty when Cloudflare does not know. */
    country: text("country").notNull(),
    visits: integer("visits").notNull(),
    visitors: integer("visitors").notNull(),
    mobile: integer("mobile").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.country] })],
);

export const auditLogs = sqliteTable("audit_logs", {
  id: id(),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target").notNull(),
  details: json("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
});

/** Counters for rare things, such as reports or sign-in codes. Busy routes use Cloudflare's own limiter, which writes nothing here. */
export const limits = sqliteTable("limits", {
  /** What is counted and a hash of who did it. */
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetsAt: time("resets_at").notNull(),
});
