/**
 * Records the short gameplay clips that tiles play under the mouse, by really playing each of our games.
 * Start `pnpm dev` first, then: node apps/web/scripts/previews.mjs [slug ...]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.join(import.meta.dirname, "../../..");
const { chromium } = createRequire(path.join(root, "package.json"))("@playwright/test");
const out = path.join(root, "apps/web/public/assets/previews");
const WIDTH = 720, HEIGHT = 480, WARM_UP_MS = 3500, LENGTH_MS = 6000, BITS = 900_000;

/** Lets the player below see a game's own state. */
const PEEK = {
  "lane-rush": "() => ({ s })", "kite-fight": "() => ({ s })", "tea-stop": "() => ({ s })", "snake-snack": "() => ({ game })",
  "block-party": "() => ({ board, tray, fits, place })", carrom: "() => ({ coins, striker, busy })", "three-dots": "() => ({ game, dotHeight, phase })",
};

/** Runs inside the game's page, once per frame. */
function playInPage(slug) {
  const canvas = document.getElementById("stage");
  canvas.setPointerCapture = () => {};
  const key = (name, type = "keydown") => dispatchEvent(new KeyboardEvent(type, { key: name }));
  const pointer = (type, x, y, w, h) => {
    const box = canvas.getBoundingClientRect(), scale = Math.min(box.width / w, box.height / h);
    canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: box.left + (box.width - w * scale) / 2 + x * scale, clientY: box.top + (box.height - h * scale) / 2 + y * scale }));
  };
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const drag = async (from, to, w, h, ms) => {
    pointer("pointerdown", ...from, w, h);
    for (let t = 0; t <= 1; t += 16 / ms) {
      const e = t * t * (3 - 2 * t);
      pointer("pointermove", from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, w, h);
      await wait(16);
    }
    pointer("pointermove", ...to, w, h);
    await wait(90);
    pointer("pointerup", ...to, w, h);
  };
  let held = false;
  const frames = {
    "lane-rush"() {
      const { s } = window.peek();
      const next = s.things.find((t) => t.x + t.w > 76);
      if (s.y === 0 && held) { key(" ", "keyup"); held = false; }
      if (s.y === 0 && next && next.x - 90 < s.speed * 0.24) { key(" "); held = true; }
    },
    "kite-fight"() {
      const { s } = window.peek();
      const near = s.rivals.filter((r) => r.x > s.x - 45 && r.x < s.x + 230);
      const goal = s.spools.find((p) => p.x > s.x && p.x < s.x + 260)?.y ?? 160;
      let best = 160, most = -Infinity;
      for (let y = 50; y <= 270; y += 10) {
        const worth = Math.min(75, ...near.map((r) => Math.abs(r.y - y))) * 4 - Math.abs(y - goal) * 0.5 - Math.abs(y - s.y) * 0.3;
        if (worth > most) { most = worth; best = y; }
      }
      key(" ", s.y + s.vy * 0.16 > best ? "keydown" : "keyup");
    },
    "snake-snack"() {
      const { game } = window.peek();
      if (game.queue.length || !game.food) return;
      const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const body = new Set(game.body.slice(0, -1).map(String));
      const seen = new Set([String(game.body[0])]);
      const line = [[game.body[0], null]];
      while (line.length) {
        const [[x, y], first] = line.shift();
        if (x === game.food[0] && y === game.food[1]) { if (first !== game.direction) key(`Arrow${first[0].toUpperCase()}${first.slice(1)}`); return; }
        for (const [name, [a, b]] of Object.entries(D)) {
          const to = [x + a, y + b];
          if (!first && D[game.direction][0] === -a && D[game.direction][1] === -b) continue;
          if (to.some((v) => v < 0 || v > 14) || body.has(String(to)) || seen.has(String(to))) continue;
          seen.add(String(to));
          line.push([to, first ?? name]);
        }
      }
    },
    "three-dots"() {
      const { game, dotHeight, phase } = window.peek();
      if (phase !== "playing") return;
      game.lanes.forEach((lane, i) => {
        if (!lane.active) return;
        const h = dotHeight(lane);
        if (h < 0.05 && lane.before > h) key("asd"[i]);
        lane.before = h;
      });
    },
  };
  const turns = {
    async "tea-stop"() {
      const { s } = window.peek();
      const i = s.seats.findIndex((g) => g && g.enter === 1);
      if (i < 0) return wait(100);
      await wait(350);
      for (const id of s.seats[i].order) { key(String(["tea", "ginger", "mint", "biscuit"].indexOf(id) + 1)); await wait(260); }
      await wait(200);
      key("qwe"[i]);
      await wait(300);
    },
    async "block-party"() {
      const { board, tray, fits, place } = window.peek();
      let best;
      tray.forEach((piece, i) => piece && board.forEach((row, y) => row.forEach((_, x) => {
        if (!fits(board, piece.cells, x, y)) return;
        const copy = board.map((r) => [...r]);
        const { lines } = place(copy, piece, x, y);
        const touching = piece.cells.reduce((n, [a, b]) => n + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([c, d]) => (board[y + b + d]?.[x + a + c] ?? 1) !== 0).length, 0);
        const worth = lines * 100 + touching + piece.cells.length * 2;
        if (!best || worth > best.worth) best = { worth, i, x, y, cells: piece.cells };
      })));
      if (!best) return wait(500);
      const wide = Math.max(...best.cells.map((c) => c[0])) + 1, tall = Math.max(...best.cells.map((c) => c[1])) + 1;
      await drag([471, 63 + best.i * 110], [40 + best.x * 40 + wide * 20, 4 + best.y * 40 + tall * 40 + 24], 540, 332, 420);
      await wait(130);
    },
    async carrom() {
      const { coins, striker, busy } = window.peek();
      if (busy || !coins.length) return wait(60);
      const coin = coins[Math.floor(Math.random() * coins.length)];
      const at = [striker.x + 20, striker.y + 20], dx = coin.x - striker.x, dy = coin.y - striker.y, d = Math.hypot(dx, dy);
      await drag(at, [at[0] - (dx / d) * 105, Math.min(at[1] - (dy / d) * 105, at[1] + 105)], 440, 440, 520);
      await wait(200);
    },
  };
  if (frames[slug]) { const loop = () => { frames[slug](); requestAnimationFrame(loop); }; loop(); }
  else void (async () => { for (;;) await turns[slug](); })();
}

/** Runs in the page: films a canvas on the game's own background. */
async function film({ ms, bits, width, height }) {
  const stage = document.getElementById("stage");
  const copy = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = copy.getContext("2d");
  const back = [document.body, document.documentElement].map((e) => getComputedStyle(e).backgroundColor).find((c) => c !== "rgba(0, 0, 0, 0)") ?? "#101a33";
  const paint = () => { ctx.fillStyle = back; ctx.fillRect(0, 0, width, height); ctx.drawImage(stage, 0, 0, width, height); requestAnimationFrame(paint); };
  paint();
  return window.record(copy, ms, bits);
}
/** In every page: canvas in, WebM as base64 out. */
function addRecorder() {
  window.record = async (canvas, ms, bits) => {
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: "video/webm;codecs=vp9", videoBitsPerSecond: bits });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, ms));
    recorder.stop();
    await stopped;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = "";
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  };
}

/** Five Letters is a page and not a canvas, so it is filmed as a row of pictures. */
async function filmWords(page, context) {
  await page.setViewportSize({ width: 900, height: 600 });
  const shots = [];
  const shoot = async (ms) => shots.push({ ms, src: `data:image/jpeg;base64,${(await page.screenshot({ type: "jpeg", quality: 92 })).toString("base64")}` });
  await page.evaluate(() => window.practice());
  const word = await page.evaluate(() => window.peek().word);
  const words = await page.evaluate(() => window.peek().WORDS);
  const alike = (w) => [...w].filter((c, i) => c === word[i]).length;
  const guesses = [words.find((w) => alike(w) === 1), words.find((w) => alike(w) === 2), words.find((w) => alike(w) === 3), word].filter(Boolean);
  await shoot(400);
  for (const guess of guesses) {
    for (const letter of guess) { await page.keyboard.press(letter); await shoot(130); }
    await page.keyboard.press("Enter");
    await shoot(700);
  }
  const studio = await context.newPage();
  await studio.goto("about:blank");
  return studio.evaluate(async ({ shots, width, height, bits }) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const ctx = canvas.getContext("2d");
    const images = await Promise.all(shots.map(async ({ src, ms }) => { const image = new Image(); image.src = src; await image.decode(); return { image, ms }; }));
    const total = images.reduce((n, i) => n + i.ms, 0);
    const start = performance.now();
    const paint = () => {
      let left = performance.now() - start, i = 0;
      while (i < images.length - 1 && left > images[i].ms) left -= images[i++].ms;
      ctx.drawImage(images[i].image, 0, 0, width, height);
      requestAnimationFrame(paint);
    };
    paint();
    return window.record(canvas, total, bits);
  }, { shots, width: WIDTH, height: HEIGHT, bits: BITS });
}

mkdirSync(out, { recursive: true });
const all = JSON.parse(readFileSync(path.join(root, "games/catalog.json"), "utf8")).map((g) => g.slug);
const wanted = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
for (const slug of wanted.length ? wanted : all) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
  await context.addInitScript(addRecorder);
  const page = await context.newPage();
  await page.route("**/main.js", async (route) => {
    const response = await route.fetch();
    const extra = slug === "five-letters" ? "window.practice = () => begin(false); window.peek = () => ({ word, WORDS });" : `window.peek = ${PEEK[slug]};`;
    // Before the game's last lines, which may wait for the site around the game.
    await route.fulfill({ response, body: (await response.text()).replace(/^((?:import .*\n)+)/, `$1${extra}\n`) });
  });
  await page.goto(`http://${slug}.localhost:4000/`);
  await page.waitForTimeout(800);
  let clip;
  if (slug === "five-letters") clip = await filmWords(page, context);
  else {
    if (slug === "three-dots") await page.keyboard.press("a");
    else await page.evaluate(() => document.getElementById("action").click());
    await page.evaluate(playInPage, slug);
    await page.waitForTimeout(slug === "three-dots" ? 14_000 : WARM_UP_MS);
    clip = await page.evaluate(film, { ms: LENGTH_MS, bits: BITS, width: WIDTH, height: HEIGHT });
    console.log(slug, "still playing:", await page.evaluate(() => document.getElementById("panel").hidden), "score:", await page.evaluate(() => document.getElementById("score").textContent));
  }
  writeFileSync(path.join(out, `${slug}.webm`), Buffer.from(clip, "base64"));
  await context.close();
}
await browser.close();
