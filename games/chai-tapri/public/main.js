import { CORAL, INK, MINT, SUN, box, disc, run, shape, sound, text } from "./kit.js";

const ITEMS = [
  { id: "chai", label: "Chai" },
  { id: "adrak", label: "Adrak" },
  { id: "elaichi", label: "Elaichi" },
  { id: "biscuit", label: "Biscuit" },
];
const SHIRTS = [CORAL, MINT, "#4aa8ff", "#e94f7c", "#8659c9"];
const SKINS = ["#a9693f", "#c98a5a", "#8a5230"];
let s;

const seat = (i) => 90 + i * 150;
const button = (i) => ({ x: 14 + i * 114, y: 322, w: 108, h: 74 });
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

function start() {
  s = { seats: [null, null, null], tray: [], lives: 3, wait: 0.2, served: 0, time: 0 };
}
function order() {
  const extras = ITEMS.slice(1).filter(() => Math.random() < Math.min(0.2 + s.served * 0.02, 0.55));
  return ["chai", ...extras.map((e) => e.id)];
}
function toggle(k, id) {
  s.tray = s.tray.includes(id) ? s.tray.filter((x) => x !== id) : [...s.tray, id];
  sound("tap");
}
function serve(k, i) {
  const guest = s.seats[i];
  if (!guest || guest.leaving) return;
  if (!same(guest.order, s.tray)) {
    guest.left -= guest.patience * 0.2;
    sound("bad");
    return;
  }
  const tip = Math.ceil((guest.left / guest.patience) * 5);
  k.add(guest.order.length * 5 + tip);
  k.burst(seat(i), 170, SUN, 12);
  sound("great");
  s.served++;
  s.tray = [];
  s.seats[i] = null;
}
function update(k, dt) {
  s.time += dt;
  s.wait -= dt;
  const free = s.seats.findIndex((g) => !g);
  if (s.wait <= 0 && free >= 0) {
    const patience = Math.max(6, 15 - s.served * 0.25);
    s.seats[free] = { order: order(), patience, left: patience, shirt: SHIRTS[Math.floor(Math.random() * 5)], skin: SKINS[Math.floor(Math.random() * 3)], enter: 0 };
    s.wait = Math.max(1.4, 4 - s.served * 0.1);
  }
  s.seats.forEach((g, i) => {
    if (!g) return;
    g.enter = Math.min(1, g.enter + dt * 4);
    g.left -= dt;
    if (g.left > 0) return;
    s.seats[i] = null;
    s.lives--;
    sound("bad");
    if (s.lives === 0) k.over();
  });
  k.info(`${s.lives} ${s.lives === 1 ? "chance" : "chances"} left`);
}
function icon(ctx, id, x, y) {
  if (id === "chai") {
    shape(ctx, [[x - 11, y - 14], [x + 11, y - 14], [x + 8, y + 14], [x - 8, y + 14]], "#e9f3f5");
    shape(ctx, [[x - 10, y - 8], [x + 10, y - 8], [x + 7.6, y + 12], [x - 7.6, y + 12]], "#b8692f");
  } else if (id === "adrak") {
    box(ctx, x - 13, y - 5, 26, 12, 6, "#d9a860");
    box(ctx, x - 5, y - 13, 11, 14, 5, "#d9a860");
    box(ctx, x + 3, y + 1, 9, 12, 4, "#c08f47");
  } else if (id === "elaichi") {
    for (const [a, r] of [[-6, -0.5], [6, 0.4]]) {
      ctx.fillStyle = a < 0 ? "#7fb95a" : "#5f9a41";
      ctx.beginPath(); ctx.ellipse(x + a, y, 6, 12, r, 0, 7); ctx.fill();
    }
  } else {
    box(ctx, x - 14, y - 10, 28, 20, 4, "#dba35a");
    for (const a of [-7, 0, 7]) for (const b of [-4, 4]) disc(ctx, x + a, y + b, 1.5, "#9b6a2f");
  }
}
function draw(k, ctx) {
  const l = k.left, wide = k.right - k.left;
  box(ctx, l, k.top, wide, k.bottom - k.top, 0, "#1f3b57");
  box(ctx, l, 70, wide, 200, 0, "#29506f");
  for (const x of [l + 40, k.right - 90]) box(ctx, x, 100, 50, 60, 4, "#ffd876");
  s.seats.forEach((g, i) => {
    if (!g) return;
    const x = seat(i);
    const y = 60 * (1 - g.enter);
    box(ctx, x - 32, 196 + y, 64, 80, 22, g.shirt);
    disc(ctx, x, 172 + y, 25, g.skin);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(x, 167 + y, 25, Math.PI, 0); ctx.fill();
    disc(ctx, x - 8, 174 + y, 2.6, INK); disc(ctx, x + 8, 174 + y, 2.6, INK);
    const mood = g.left / g.patience;
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.beginPath();
    if (mood > 0.4) ctx.arc(x, 180 + y, 7, 0.3, Math.PI - 0.3); else ctx.arc(x, 190 + y, 7, Math.PI + 0.3, -0.3);
    ctx.stroke();
    const w = g.order.length * 32 + 12;
    box(ctx, x - w / 2, 88, w, 46, 12, "#fff");
    shape(ctx, [[x - 7, 133], [x + 7, 133], [x, 143]], "#fff");
    g.order.forEach((id, n) => icon(ctx, id, x - w / 2 + 22 + n * 32, 108));
    box(ctx, x - w / 2 + 8, 125, w - 16, 4, 2, "#d8dde8");
    box(ctx, x - w / 2 + 8, 125, (w - 16) * Math.max(0, mood), 4, 2, mood > 0.4 ? MINT : CORAL);
  });
  box(ctx, l, 252, wide, 60, 0, "#8a5330");
  box(ctx, l, 252, wide, 8, 0, "#b87743");
  box(ctx, l, 312, wide, k.bottom - 312, 0, "#5e3720");
  box(ctx, 150, 268, 180, 36, 10, "#c9d1e0");
  if (!s.tray.length) text(ctx, "Tray", 240, 286, 14, "#5a657f");
  s.tray.forEach((id, i) => icon(ctx, id, 240 + (i - (s.tray.length - 1) / 2) * 36, 284));
  const stripes = Math.ceil(wide / 40) + 1;
  for (let i = 0; i < stripes; i++) {
    const x = l + i * 40;
    box(ctx, x, 36, 40, 26, 0, i % 2 ? "#fff3dc" : CORAL);
    disc(ctx, x + 20, 62, 20, i % 2 ? "#fff3dc" : CORAL);
  }
  box(ctx, l, k.top, wide, 40 - k.top, 0, "#7d2f22");
  ITEMS.forEach((item, i) => {
    const b = button(i);
    const on = s.tray.includes(item.id);
    box(ctx, b.x, b.y, b.w, b.h, 12, on ? SUN : "#fff3dc");
    icon(ctx, item.id, b.x + b.w / 2, b.y + 27);
    text(ctx, item.label, b.x + b.w / 2, b.y + 59, 14, INK);
  });
}

run({
  title: "Chai Tapri",
  text: "Put what a customer wants on the tray, then tap that customer to serve.",
  keys: "1 to 4 add items. Q, W, E serve",
  back: "#7d2f22",
  size: () => ({ w: 480, h: 410 }),
  start, update, draw,
  down(k, x, y) {
    const i = ITEMS.findIndex((_, n) => { const b = button(n); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; });
    if (i >= 0) return toggle(k, ITEMS[i].id);
    if (y > 70 && y < 262) serve(k, Math.max(0, Math.min(2, Math.round((x - 90) / 150))));
  },
  key(k, name, pressed) {
    if (!/^[1-4qwe]$/.test(name)) return false;
    if (!pressed) return;
    if (/\d/.test(name)) toggle(k, ITEMS[name - 1].id); else serve(k, "qwe".indexOf(name));
  },
});
