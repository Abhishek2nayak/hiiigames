import { hostname } from "node:os";
import path from "node:path";
import { connect } from "./api.ts";
import { processNext } from "./job.ts";
import { publishOwnGames } from "./own-games.ts";
import { findScanner } from "./virus.ts";
import { backUp, backupIsDue, openAddresses } from "./wrangler.ts";

const HELP = `Checks uploaded games on this computer.

  pnpm processor run         works until you press Ctrl+C, and saves a backup once a day
  pnpm processor once        works until nothing is waiting, then ends
  pnpm processor own-games   publishes the games in this repository
  pnpm processor backup      saves the database`;

const origin = (process.env.SITE_ORIGIN ?? "http://localhost:4000").replace(/\/$/, "");
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(origin);
const key = process.env.PROCESSOR_KEY || (local ? "local-processor-key" : "");
/** On the same drive as the repository, because the system drive may be small. */
const folder = path.resolve(process.env.PROCESSOR_DIR ?? path.join(import.meta.dirname, "../../../.data/processor"));

const stop = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    // Twice means "now". The job becomes free again by itself.
    if (stop.signal.aborted) process.exit(1);
    console.log("Stopping. The job goes back to the queue.");
    stop.abort();
  });
}
const sleep = (ms: number) => new Promise<void>((resolve) => {
  const timer = setTimeout(resolve, ms);
  stop.signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
});

async function work(forever: boolean) {
  const api = connect({ origin, key, worker: hostname().slice(0, 60) });
  const scanner = findScanner();
  console.log(`Checking uploads of ${origin} with ${scanner.name}`);
  let nextBackup = 0;
  for (let quiet = 0; !stop.signal.aborted;) {
    if (forever && !local && Date.now() > nextBackup && (await backupIsDue(folder))) {
      nextBackup = Date.now() + 3_600_000;
      await backUp(folder).then((file) => console.log(`Backup saved: ${file}`), (error) => { console.error(error.message); });
    }
    let outcome: Awaited<ReturnType<typeof processNext>> | "offline" = "offline";
    try {
      outcome = await processNext(api, { folder, scanner, stop: stop.signal, opened: (job) => openAddresses([job.previewId, job.slug]) });
    } catch (error) {
      if (!forever) throw error;
      console.error(error instanceof Error ? error.message : error);
    }
    if (outcome !== "nothing" && outcome !== "offline") { quiet = 0; continue; }
    if (!forever) return;
    // Asks less often the longer nothing happens. Every question counts against the free requests of the day.
    await sleep(local ? 1000 : Math.min(60_000, 15_000 + 5000 * quiet++));
  }
}

const command = process.argv[2];
if (!key) throw new Error("Missing setting PROCESSOR_KEY");
if (command === "run") await work(true);
else if (command === "once") await work(false);
else if (command === "own-games") await publishOwnGames(connect({ origin, key, worker: hostname().slice(0, 60) }), { folder, opened: openAddresses });
else if (command === "backup") console.log(`Saved: ${await backUp(folder)}`);
else { console.log(HELP); process.exitCode = command ? 1 : 0; }
