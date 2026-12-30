/**
 * `pnpm setup:cloudflare <name>`: makes the database, the three buckets and .env.live. Puts nothing online.
 * <name> is the part before .workers.dev in your account. Doing it again changes only what is missing.
 */
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseEnv } from "node:util";
import { BUCKETS, DATABASE, LIVE, run, workersAddresses } from "./configs.ts";

const DAY = 86_400;
/** Near most of the first players. Cloudflare only looks at this while something is new. */
const REGION = "apac";

if (!existsSync(LIVE)) {
  const name = process.argv[2] ?? "";
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error("Say which account: pnpm setup:cloudflare <the part before .workers.dev>");
  const secret = () => randomBytes(32).toString("base64url");
  const { SITE_ORIGIN, STUDIO_ORIGIN, GAMES_ORIGIN_TEMPLATE } = workersAddresses(name);
  await writeFile(LIVE, `# The live platform. Private: never commit this file, and keep a copy somewhere safe.
# Changing AUTH_SECRET signs everyone out and breaks every authenticator app.

SITE_ORIGIN=${SITE_ORIGIN}
STUDIO_ORIGIN=${STUDIO_ORIGIN}
GAMES_ORIGIN_TEMPLATE=${GAMES_ORIGIN_TEMPLATE}

AUTH_SECRET=${secret()}
INTERNAL_KEY=${secret()}
PROCESSOR_KEY=${secret()}

# The team, separated by commas. They may open a studio, and become reviewers when they sign up.
# While everything is on workers.dev, a studio is only for these people
STUDIO_EMAILS=
# This account is always an admin. It gives the others their roles, on the Team page of the admin site
OWNER_EMAIL=

# Email: a Gmail account with an app password. Or, once there is a domain, RESEND_API_KEY and EMAIL_FROM.
GMAIL_USER=
GMAIL_APP_PASSWORD=
RESEND_API_KEY=
EMAIL_FROM=
# Gets an email when something breaks or an upload waits
ALERT_EMAIL=
# Shown on the site, and answers to our emails go there. Do not use a personal address
CONTACT_EMAIL=

# Without these there is no Google button, and no check for bots at sign-in
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET=

# ZIPs go straight from the browser to R2 when all three are set.
# QUARANTINE_URL looks like https://ACCOUNT_ID.r2.cloudflarestorage.com/${BUCKETS.quarantine}
QUARANTINE_URL=
R2_KEY_ID=
R2_SECRET=

# The Cloudflare account everything belongs to. "wrangler whoami" shows it
CLOUDFLARE_ACCOUNT_ID=

# Filled in by pnpm setup:cloudflare
D1_ID=
`, { mode: 0o600 });
  console.log("Made .env.live with new secrets");
}

const databases = async () => JSON.parse(await run(["d1", "list", "--json"])) as { uuid: string; name: string }[];
let database = (await databases()).find((d) => d.name === DATABASE);
if (!database) {
  await run(["d1", "create", DATABASE, "--location", REGION]);
  console.log(`Made the database ${DATABASE}`);
  database = (await databases()).find((d) => d.name === DATABASE)!;
}

const known = await run(["r2", "bucket", "list"]);
for (const bucket of Object.values(BUCKETS)) {
  if (new RegExp(`^name:\\s+${bucket}\\s*$`, "m").test(known)) continue;
  await run(["r2", "bucket", "create", bucket, "--location", REGION]);
  console.log(`Made the bucket ${bucket}`);
}

const text = await readFile(LIVE, "utf8");
if (!/^D1_ID=.+$/m.test(text)) await writeFile(LIVE, text.replace(/^D1_ID=.*$/m, `D1_ID=${database.uuid}`));
const { STUDIO_ORIGIN = "" } = parseEnv(await readFile(LIVE, "utf8"));

const folder = await mkdtemp(path.join(tmpdir(), "hiii-setup-"));
try {
  const file = path.join(folder, "rules.json");
  const forget = (id: string, days: number) => ({
    id, enabled: true, conditions: { prefix: "" },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: days * DAY } },
    abortMultipartUploadsTransition: { condition: { type: "Age", maxAge: DAY } },
  });
  // The API deletes what it no longer needs. These catch whatever it missed.
  for (const [bucket, days] of [[BUCKETS.quarantine, 14], [BUCKETS.backups, 60]] as const) {
    await writeFile(file, JSON.stringify({ rules: [forget(`after-${days}-days`, days)] }));
    await run(["r2", "bucket", "lifecycle", "set", bucket, "--file", file, "--force"]);
  }
  // Only the Studio may send ZIPs from a browser, and only to an address that the API signed.
  await writeFile(file, JSON.stringify({ rules: [{ allowed: { origins: [STUDIO_ORIGIN], methods: ["PUT"], headers: ["content-type", "if-none-match"] }, maxAgeSeconds: 3600 }] }));
  await run(["r2", "bucket", "cors", "set", BUCKETS.quarantine, "--file", file, "--force"]);
} finally {
  await rm(folder, { recursive: true, force: true });
}
console.log("The database and the buckets are ready. Fill in .env.live, then: pnpm deploy:platform --dry-run");
