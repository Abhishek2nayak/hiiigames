/**
 * `pnpm team:passwords`: makes the accounts of the team (STUDIO_EMAILS and OWNER_EMAIL) with a random first password each.
 * Whoever already has a password keeps it. The passwords end up in one file on this computer and nowhere else.
 */
import { randomInt, randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { hashPassword } from "../../apps/api/src/passwords.ts";
import { adminOrigin } from "../../apps/processor/src/addresses.ts";
import { DATABASE, LIVE, root, run, writeConfig } from "./configs.ts";

const settings = existsSync(LIVE) ? parseEnv(readFileSync(LIVE, "utf8")) : {};
const secret = settings.AUTH_SECRET, owner = settings.OWNER_EMAIL?.trim().toLowerCase() ?? "";
if (!secret || !settings.D1_ID) throw new Error("AUTH_SECRET or D1_ID is missing in .env.live");
const team = [...new Set([owner, ...(settings.STUDIO_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim())])].filter((e) => /^[^\s'"@]+@[^\s'"@]+$/.test(e));

const folder = path.join(root, ".data/team"), out = path.join(root, ".data/team-passwords.txt");
if (existsSync(out)) throw new Error(`${out} is still there. Note the passwords, delete the file, then try again`);
await mkdir(folder, { recursive: true });
try {
  const config = await writeConfig("api", folder, { database_id: settings.D1_ID });
  const d1 = (...args: string[]) => run(["d1", "execute", DATABASE, "--remote", "--config", config, ...args]);
  const have = JSON.parse(await d1("--json", "--command", "select lower(u.email) as email from user u join account a on a.user_id = u.id and a.provider_id = 'credential' and a.password is not null"))[0].results.map((r: { email: string }) => r.email) as string[];

  // Without letters and digits that look alike.
  const signs = "abcdefghjkmnpqrstuvwxyz23456789";
  const word = () => Array.from({ length: 5 }, () => signs[randomInt(signs.length)]).join("");
  const sql: string[] = [], lines: string[] = [];
  for (const email of team.filter((e) => !have.includes(e))) {
    const password = [word(), word(), word(), word()].join("-");
    sql.push(
      `insert into user (id, name, email, email_verified, adult, role) values ('${randomUUID()}', '${email.split("@")[0]}', '${email}', 1, 1, '${email === owner ? "admin" : "reviewer"}') on conflict (email) do nothing;`,
      `insert into account (id, account_id, provider_id, user_id, password) select '${randomUUID()}', id, 'credential', id, '${await hashPassword(secret, password)}' from user where email = '${email}' and not exists (select 1 from account a where a.user_id = user.id and a.provider_id = 'credential');`,
    );
    lines.push(`${email}\n${password}\n`);
  }
  if (!lines.length) console.log("Everybody on the team already has a password");
  else {
    const file = path.join(folder, "team.sql");
    await writeFile(file, sql.join("\n"), { mode: 0o600 });
    // Written down first: a password that is only in the database helps nobody.
    await writeFile(out, `Sign in: ${adminOrigin(settings)}/signin for the team pages, ${settings.STUDIO_ORIGIN}/signin for the Studio\nGive each person only their own password, and delete this file afterwards.\n\n${lines.join("\n")}`, { mode: 0o600 });
    await d1("--yes", "--file", file).catch(async (error) => { await rm(out); throw error; });
    console.log(`${lines.length} new passwords are in ${out}`);
  }
} finally {
  await rm(folder, { recursive: true, force: true });
}
