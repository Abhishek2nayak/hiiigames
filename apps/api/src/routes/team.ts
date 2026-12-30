import { and, asc, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import type { Hono } from "hono";
import { z } from "zod";
import { type Context, HttpError, audit, body, later, requireTeam } from "../context.ts";
import { ROLES, type Role, games, invites, jobs, playDays, reports, studios, takedowns, user as users, versions, visitDays } from "../db/schema.ts";

const DAY = 86_400_000;
const DAYS = 28;

/** What the team sees: how the site is doing, where every game is, and who may do what. */
export function teamRoutes(app: Hono, ctx: Context) {
  const { db, config, sendEmail } = ctx;

  app.get("/admin/numbers", async (c) => {
    await requireTeam(ctx, c, "viewer");
    const today = Math.floor(Date.now() / DAY) * DAY;
    const name = (time: number) => new Date(time).toISOString().slice(0, 10);
    const first = name(today - (DAYS - 1) * DAY);
    const dayOf = (column: unknown) => sql<string>`strftime('%Y-%m-%d', ${column} / 1000, 'unixepoch')`;
    const [visits, countries, finished, recent, joined, [now]] = await Promise.all([
      db.select({ day: visitDays.day, visits: sql<number>`sum(${visitDays.visits})`, visitors: sql<number>`sum(${visitDays.visitors})`, mobile: sql<number>`sum(${visitDays.mobile})` })
        .from(visitDays).where(gte(visitDays.day, first)).groupBy(visitDays.day),
      db.select({ country: visitDays.country, visits: sql<number>`sum(${visitDays.visits}) as total` })
        .from(visitDays).where(gte(visitDays.day, first)).groupBy(visitDays.country).orderBy(sql`total desc`).limit(8),
      db.select({ day: playDays.day, plays: sql<number>`sum(${playDays.plays})` }).from(playDays).where(gte(playDays.day, first)).groupBy(playDays.day),
      // The last two days are not added up yet. "cross join" makes SQLite go through the index of each game, and not through every play.
      db.all<{ day: string; plays: number }>(sql`select strftime('%Y-%m-%d', p.created_at / 1000, 'unixepoch') as day, count(*) as plays
        from games g cross join plays p on p.game_id = g.id and p.created_at >= ${today - DAY} group by 1`),
      db.select({ day: dayOf(users.createdAt), accounts: sql<number>`count(*)` }).from(users).where(gte(users.createdAt, new Date(today - (DAYS - 1) * DAY))).groupBy(sql`1`),
      db.select({
        accounts: sql<number>`count(*)`, live: sql<number>`(select count(*) from games where status = 'live')`,
        checks: sql<number>`(select count(*) from ${jobs})`, reviews: sql<number>`(select count(*) from game_versions where status = 'in_review') + (select count(*) from games where details_submitted_at is not null)`,
        reports: sql<number>`(select count(*) from ${reports} where resolved_at is null)`, claims: sql<number>`(select count(*) from ${takedowns} where decided_at is null)`,
      }).from(users),
    ]);
    const find = <T extends { day: string }>(list: T[]) => { const map = new Map(list.map((d) => [d.day, d])); return (day: string) => map.get(day); };
    const visit = find(visits), done = find(finished), fresh = find(recent), account = find(joined);
    return c.json({
      now,
      countries,
      days: Array.from({ length: DAYS }, (_, i) => {
        const date = name(today - (DAYS - 1 - i) * DAY);
        const seen = visit(date);
        return {
          date, visitors: seen?.visitors ?? 0, visits: seen?.visits ?? 0, mobile: seen?.mobile ?? 0, accounts: account(date)?.accounts ?? 0,
          plays: (i >= DAYS - 2 ? fresh(date) : done(date))?.plays ?? 0,
        };
      }),
    });
  });

  app.get("/admin/games", async (c) => {
    await requireTeam(ctx, c, "viewer");
    const list = await db.select({
      id: games.id, slug: games.slug, status: games.status, featured: games.featured, plays: games.plays, details: games.draft, createdAt: games.createdAt, studio: studios.name,
      version: { number: versions.number, status: versions.status, createdAt: versions.createdAt, submittedAt: versions.submittedAt }, problem: jobs.lastError,
      reports: sql<number>`(select count(*) from reports where game_id = ${games.id} and resolved_at is null)`,
    }).from(games).innerJoin(studios, eq(studios.id, games.studioId))
      .leftJoin(versions, and(eq(versions.gameId, games.id), sql`${versions.number} = (select max(number) from game_versions where game_id = ${games.id})`))
      .leftJoin(jobs, eq(jobs.versionId, versions.id)).orderBy(desc(sql`coalesce(${versions.submittedAt}, ${versions.createdAt}, ${games.createdAt})`)).limit(500);
    return c.json({ games: list.map(({ details, ...g }) => ({ ...g, title: details.title, cover: details.cover })) });
  });

  // ---- The team

  const people = async () => {
    const [members, invited] = await Promise.all([
      db.select({ email: users.email, name: users.name, role: users.role, twoStep: users.twoFactorEnabled, createdAt: users.createdAt }).from(users)
        .where(config.studioEmails.length || config.ownerEmail ? sql`${ne(users.role, "player")} or ${inArray(sql`lower(${users.email})`, [...config.studioEmails, config.ownerEmail])}` : ne(users.role, "player")).orderBy(asc(users.createdAt)),
      db.select().from(invites),
    ]);
    const known = new Set([...members, ...invited].map((p) => p.email.toLowerCase()));
    const waiting: { email: string; role: Role }[] = [
      ...invited.filter((p) => p.role !== "player"),
      // From the settings, without an account and without a role from an admin.
      ...[...new Set([config.ownerEmail, ...config.studioEmails])].filter((email) => email && !known.has(email)).map((email) => ({ email, role: "reviewer" as const })),
    ];
    return [
      ...members.map((m) => ({ ...m, twoStep: Boolean(m.twoStep), joined: true })),
      ...waiting.map(({ email, role }) => ({ email, role, name: null, twoStep: false, joined: false })),
    ].map((p) => { const owner = p.email.toLowerCase() === config.ownerEmail; return { ...p, owner, role: owner ? "admin" as const : p.role }; });
  };

  app.get("/admin/team", async (c) => {
    await requireTeam(ctx, c, "admin");
    return c.json({ people: await people() });
  });

  /** Adds somebody, or changes what they may do. "player" takes them off the team. */
  app.post("/admin/team", async (c) => {
    const admin = await requireTeam(ctx, c, "admin");
    const { email, role } = await body(c, z.object({ email: z.string().trim().toLowerCase().pipe(z.email("Type a full email address").max(200)), role: z.enum(ROLES) }));
    // So there is always an admin left.
    if (email === config.ownerEmail) throw new HttpError(409, "owner", "The owner is always an admin");
    if (email === admin.email.toLowerCase()) throw new HttpError(409, "yourself", "Another admin has to change your role");
    const [member] = await db.select({ id: users.id, role: users.role, verified: users.emailVerified }).from(users).where(eq(sql`lower(${users.email})`, email));
    if (member) {
      if (!member.verified && role !== "player") throw new HttpError(409, "not_verified", "This person has to sign in with a code from an email first");
      await db.batch([db.update(users).set({ role }).where(eq(users.id, member.id)), audit(db, admin.id, "team.role", member.id, { person: email, role })]);
    } else {
      await db.batch([
        db.insert(invites).values({ email, role }).onConflictDoUpdate({ target: invites.email, set: { role } }),
        audit(db, admin.id, "team.invite", email, { person: email, role }),
      ]);
    }
    if (role !== "player" && (!member || member.role === "player")) {
      later(c, sendEmail(email, {
        subject: "You are on the hiiigames team",
        text: [`${admin.name} added you as ${role === "admin" ? "an admin" : `a ${role}`}. ${member ? "Sign in" : "Create an account with this email address"}, then set a password and turn on two-step sign-in on your account page.`],
        button: { label: "Open the team pages", url: `${config.adminOrigin}/${member ? "signin" : "signin?new"}` },
      }).catch((error) => ctx.alert("An email to a new team member", error)));
    }
    return c.json({ people: await people() });
  });
}
