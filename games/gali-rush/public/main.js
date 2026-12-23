import { CORAL, INK, MINT, SUN, box, disc, run, shape, sound, text } from "./kit.js";

const GROUND = 290;
const HOUSES = ["#2f6f8f", "#a6503f", "#4f7f5c", "#8a5a86", "#b57b3a"];
const KINDS = {
  matka: { w: 34, h: 40 },
  cow: { w: 74, h: 44 },
  auto: { w: 86, h: 66 },
  crates: { w: 42, h: 76 },
};
let s;

function start() {
  s = { y: 0, vy: 0, jumps: 0, held: false, speed: 250, distance: 0, next: 420, things: [], coins: [], dead: false };
}
function jump() {
  if (s.jumps >= 2) return;
  s.vy = s.jumps ? 470 : 540;
  s.jumps++;
  s.held = true;
  sound("tap");
}
function update(k, dt) {
  s.speed = Math.min(520, 250 + s.distance / 60);
  const step = s.speed * dt;
  s.distance += step;
  // Letting go early makes a shorter jump.
  s.vy -= (s.vy > 0 && s.held ? 1250 : 2100) * dt;
  s.y = Math.max(0, s.y + s.vy * dt);
  if (s.y === 0) { s.vy = 0; s.jumps = 0; }

  s.next -= step;
  if (s.next <= 0) {
    const names = Object.keys(KINDS).slice(0, 2 + Math.floor(s.distance / 2500));
    const kind = names[Math.floor(Math.random() * names.length)];
    s.things.push({ kind, x: k.right + 60, ...KINDS[kind] });
    if (Math.random() < 0.7) {
      for (let i = 0; i < 3; i++) s.coins.push({ x: k.right + 60 + KINDS[kind].w / 2 + (i - 1) * 34, y: KINDS[kind].h + 62 - Math.abs(i - 1) * 12 });
    }
    s.next = s.speed * (1.05 + Math.random() * 0.8);
  }
  for (const list of [s.things, s.coins]) for (const item of list) item.x -= step;
  s.things = s.things.filter((t) => t.x > k.left - 120);

  const px = 90;
  s.coins = s.coins.filter((c) => {
    if (Math.hypot(c.x - px, c.y - (s.y + 28)) < 32) {
      k.add(5);
      sound("good");
      k.burst(c.x, GROUND - c.y, SUN, 6);
      return false;
    }
    return c.x > k.left - 40;
  });
  for (const t of s.things) {
    if (!t.passed && t.x + t.w < px - 14) { t.passed = true; k.add(1); }
    if (px + 11 > t.x + 5 && px - 11 < t.x + t.w - 5 && s.y < t.h - 7) {
      s.dead = true;
      sound("bad");
      k.burst(px, GROUND - s.y - 30, CORAL, 18);
      k.over();
      return;
    }
  }
}
function house(ctx, x, i) {
  const h = 110 + ((i * 47) % 60);
  box(ctx, x, GROUND - h, 124, h, 4, HOUSES[((i % 5) + 5) % 5]);
  box(ctx, x - 4, GROUND - h - 8, 132, 12, 4, "#f0dcb8");
  const lit = i % 3 !== 0;
  box(ctx, x + 18, GROUND - h + 26, 28, 34, 3, lit ? "#ffd876" : "#22324f");
  box(ctx, x + 76, GROUND - h + 26, 28, 34, 3, lit ? "#22324f" : "#ffd876");
  if (i % 2) box(ctx, x + 44, GROUND - 58, 36, 58, 4, "#22324f");
  else {
    shape(ctx, [[x + 10, GROUND - 62], [x + 114, GROUND - 62], [x + 122, GROUND - 42], [x + 2, GROUND - 42]], i % 4 ? CORAL : MINT);
    box(ctx, x + 14, GROUND - 42, 96, 42, 0, "#22324f");
  }
}
const DRAW = {
  matka(ctx, x) {
    ctx.fillStyle = "#c65d34";
    ctx.beginPath(); ctx.ellipse(x + 17, GROUND - 17, 17, 17, 0, 0, 7); ctx.fill();
    box(ctx, x + 7, GROUND - 40, 20, 8, 4, "#e27a4a");
    box(ctx, x + 10, GROUND - 35, 14, 8, 0, "#c65d34");
  },
  cow(ctx, x) {
    box(ctx, x + 8, GROUND - 32, 58, 32, 15, "#f6efe2");
    disc(ctx, x + 44, GROUND - 20, 8, "#8b5e3c");
    box(ctx, x, GROUND - 42, 26, 22, 9, "#f6efe2");
    box(ctx, x - 2, GROUND - 30, 14, 11, 5, "#f0b7a4");
    disc(ctx, x + 13, GROUND - 34, 2.4, INK);
    shape(ctx, [[x + 12, GROUND - 41], [x + 8, GROUND - 51], [x + 18, GROUND - 42]], "#d8c7a4");
  },
  auto(ctx, x) {
    box(ctx, x, GROUND - 40, 86, 30, 8, "#1c9c6d");
    box(ctx, x + 6, GROUND - 66, 72, 32, 12, SUN);
    box(ctx, x + 14, GROUND - 56, 24, 20, 4, "#bfe4f2");
    box(ctx, x + 46, GROUND - 56, 24, 20, 4, "#22324f");
    for (const w of [16, 70]) { disc(ctx, x + w, GROUND - 9, 9, "#111728"); disc(ctx, x + w, GROUND - 9, 4, "#c9d1e6"); }
  },
  crates(ctx, x) {
    for (let i = 0; i < 2; i++) {
      box(ctx, x, GROUND - 38 * (i + 1), 42, 36, 4, i ? "#d39a55" : "#b97f3f");
      box(ctx, x + 5, GROUND - 38 * (i + 1) + 8, 32, 5, 2, "#8f5d2b");
      box(ctx, x + 5, GROUND - 38 * (i + 1) + 22, 32, 5, 2, "#8f5d2b");
    }
  },
};
function runner(ctx) {
  const x = 90;
  const y = GROUND - s.y;
  const swing = s.y > 0 ? 0.9 : Math.sin(s.distance / 16);
  ctx.lineCap = "round";
  ctx.lineWidth = 8;
  for (const side of [-1, 1]) {
    ctx.strokeStyle = side < 0 ? "#24345c" : "#34497d";
    ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x + swing * side * 13, y - 4); ctx.stroke();
  }
  box(ctx, x - 13, y - 52, 26, 32, 11, SUN);
  ctx.strokeStyle = "#d8902f";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x, y - 42); ctx.lineTo(x - swing * 13, y - 28); ctx.stroke();
  disc(ctx, x + 2, y - 64, 13, "#a9693f");
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x + 1, y - 67, 13, Math.PI, Math.PI * 2.05); ctx.fill();
  if (s.dead) text(ctx, "×", x + 8, y - 62, 12, INK);
  else disc(ctx, x + 8, y - 63, 2, INK);
}
function draw(k, ctx) {
  const wide = k.right - k.left;
  box(ctx, k.left, k.top, wide, k.bottom - k.top, 0, "#24406b");
  disc(ctx, k.right - 90, 70, 26, "#ffe2a0");
  const far = (s.distance * 0.15) % 90;
  for (let x = k.left - far - 90; x < k.right; x += 90) box(ctx, x, 150 + (Math.round((x + far) / 90) % 2) * 18, 78, 200, 4, "#1c3358");
  const shift = s.distance * 0.45;
  const first = Math.floor((k.left + shift) / 136);
  for (let i = first; i * 136 - shift < k.right; i++) house(ctx, i * 136 - shift, i);
  box(ctx, k.left, GROUND, wide, k.bottom - GROUND, 0, "#4a4458");
  box(ctx, k.left, GROUND, wide, 6, 0, "#6d6580");
  for (let x = k.left - (s.distance % 80); x < k.right; x += 80) box(ctx, x, GROUND + 30, 40, 5, 2, "#6d6580");
  for (const c of s.coins) { disc(ctx, c.x, GROUND - c.y, 10, SUN); disc(ctx, c.x, GROUND - c.y, 5.5, "#d98f00"); }
  for (const t of s.things) DRAW[t.kind](ctx, t.x);
  runner(ctx);
}

run({
  title: "Gali Rush",
  text: "Tap to jump, tap again in the air for a second jump. Hold for a higher one.",
  keys: "Space or up arrow",
  back: "#1c3358",
  size: () => ({ w: 480, h: 360 }),
  start, update, draw,
  down: jump,
  up: () => (s.held = false),
  key(_k, name, pressed) {
    if (![" ", "arrowup", "w"].includes(name)) return false;
    if (pressed) jump(); else s.held = false;
  },
});
