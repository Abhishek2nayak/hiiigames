import assert from "node:assert/strict";

const origin = process.argv[2] ?? "http://127.0.0.1:8799";
const checks: [string, number, string][] = [
  ["/", 200, "Pick. Click. Play."],
  ["/search?q=tea", 200, "Tea Stop"],
  ["/game/lane-rush", 200, "Lane Rush"],
  ["/privacy", 200, "This launch has no accounts"],
  ["/signin", 200, "Play without an account"],
  ["/sitemap.xml", 200, "https://hiii-games.abhi18nayak.workers.dev/game/lane-rush"],
  ["/healthz", 200, '"ok":true'],
  ["/missing-page", 404, "<!DOCTYPE html>"],
];
for (const [path, status, content] of checks) {
  const response = await fetch(origin + path);
  const body = await response.text();
  assert.equal(response.status, status, path);
  assert.ok(body.toLowerCase().includes(content.toLowerCase()), `${path}: expected content missing`);
  assert.ok(!body.includes("localhost:3000"), `${path}: development URL leaked`);
  assert.ok(response.headers.get("Content-Security-Policy")?.includes("frame-ancestors 'none'"), `${path}: security headers missing`);
  console.log(`${status} ${path}`);
}
const catalog = await (await fetch(`${origin}/api/v1/games`)).json() as { games: { slug: string }[] };
assert.equal(catalog.games.length, 8);
const search = await (await fetch(`${origin}/api/v1/games?q=tea`)).json() as typeof catalog;
assert.deepEqual(search.games.map((game) => game.slug), ["tea-stop"]);
assert.equal((await fetch(`${origin}/api/v1/games/missing`)).status, 404);
assert.equal((await fetch(`${origin}/api/auth/sign-in/email`, { method: "POST" })).status, 503);
assert.equal(await (await fetch(`${origin}/api/auth/get-session`)).json(), null);
// The forms are either on, and then refuse whoever skips the bot check, or off everywhere.
const forms = (await fetch(`${origin}/contact`)).status === 200;
for (const form of ["contact", "takedowns"]) assert.equal((await fetch(`${origin}/api/v1/${form}`, { method: "POST", body: "{}" })).status, forms ? 403 : 503, form);
console.log(`Contact forms are ${forms ? "on" : "off"}.`);
console.log("Catalogue, search, guest session and unavailable writes verified.");
