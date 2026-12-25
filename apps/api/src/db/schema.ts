import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => time("created_at").notNull().defaultNow();

// ---- Accounts. Column set required by Better Auth, plus `role` and `adult`.

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: time("updated_at").notNull().defaultNow(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  role: text("role", { enum: ["player", "admin"] }).notNull().default("player"),
  adult: boolean("adult").notNull(),
});

const userId = () => text("user_id").notNull().references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: time("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: userId(),
  },
  (t) => [index().on(t.userId)],
);

export const account = pgTable(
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
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index().on(t.identifier)],
);

export const twoFactor = pgTable(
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
  (t) => [index().on(t.userId)],
);

// ---- Developers and games

export const studios = pgTable("studios", {
  id: uuid("id").primaryKey().defaultRandom(),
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

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Also the game's subdomain, where players' saves live. Never changes. */
    slug: text("slug").notNull().unique(),
    studioId: uuid("studio_id").notNull().references(() => studios.id),
    status: text("status", { enum: ["draft", "live", "unpublished", "suspended"] }).notNull().default("draft"),
    /** What the developer is editing. */
    draft: jsonb("draft").$type<GameDetails>().notNull(),
    /** What players see. Only a review copies `draft` here, so a live page cannot be changed unseen. */
    published: jsonb("published").$type<GameDetails>(),
    liveVersionId: uuid("live_version_id"),
    featured: boolean("featured").notNull().default(false),
    plays: integer("plays").notNull().default(0),
    likes: integer("likes").notNull().default(0),
    dislikes: integer("dislikes").notNull().default(0),
    publishedAt: time("published_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.studioId),
    index("games_live_popular").on(t.plays.desc(), t.id).where(sql`${t.status} = 'live'`),
    index("games_live_new").on(t.publishedAt.desc(), t.id).where(sql`${t.status} = 'live'`),
  ],
);

export type Finding = { level: "error" | "warning" | "pass"; message: string };

export const versions = pgTable(
  "game_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id").notNull().references(() => games.id),
    number: integer("number").notNull(),
    status: text("status", {
      enum: ["uploading", "processing", "failed", "ready", "in_review", "changes_requested", "rejected", "approved"],
    }).notNull(),
    notes: text("notes").notNull().default(""),
    /** Unguessable subdomain for testing before approval. */
    previewId: text("preview_id").notNull().unique(),
    /** Hash of every file. Checked again on approval, so what was reviewed is what goes live. */
    filesHash: text("files_hash"),
    bytes: integer("bytes"),
    fileCount: integer("file_count"),
    findings: jsonb("findings").$type<Finding[]>().notNull().default([]),
    submittedAt: time("submitted_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex().on(t.gameId, t.number), index().on(t.status, t.submittedAt)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    versionId: uuid("version_id").notNull().references(() => versions.id),
    reviewerId: text("reviewer_id").references(() => user.id, { onDelete: "set null" }),
    decision: text("decision", { enum: ["approved", "changes_requested", "rejected"] }).notNull(),
    note: text("note").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.versionId)],
);

// ---- Players

const gameId = () => uuid("game_id").notNull().references(() => games.id, { onDelete: "cascade" });

export const plays = pgTable(
  "plays",
  {
    id: uuid("id").primaryKey().defaultRandom(),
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
  (t) => [index().on(t.gameId, t.createdAt), index().on(t.userId, t.createdAt)],
);

export const ratings = pgTable(
  "ratings",
  { userId: userId(), gameId: gameId(), value: smallint("value").notNull(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] })],
);

export const favourites = pgTable(
  "favourites",
  { userId: userId(), gameId: gameId(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] })],
);

export const saves = pgTable(
  "game_saves",
  {
    userId: userId(),
    gameId: gameId(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gameId] })],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: gameId(),
    reason: text("reason", { enum: ["broken", "inappropriate", "copyright", "privacy", "other"] }).notNull(),
    details: text("details").notNull().default(""),
    resolvedAt: time("resolved_at"),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.resolvedAt, t.createdAt)],
);

/** Someone says a game uses their work without permission. Kept after the decision, as a record of it. */
export const takedowns = pgTable(
  "takedowns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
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
  (t) => [index().on(t.decidedAt, t.createdAt), index().on(t.gameId)],
);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
});
