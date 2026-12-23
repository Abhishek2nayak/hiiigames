import { CORAL, INK, MINT, SUN, box, disc, run, shape, sound } from "./kit.js";

const RIVALS = [["#e94f7c", "#ffd1dd"], ["#253c96", "#c4e7e5"], [MINT, "#d5fff3"]];
let s;

function start(k) {
  s = { y: 170, vy: 0, up: false, time: 0, next: 1, rivals: [], spools: [], trail: [], x: Math.max(k.left + 90, 90) };
}
function update(k, dt) {
  s.time += dt;
  const speed = Math.min(380, 190 + s.time * 3.4);
  s.vy += (s.up ? -760 : 560) * dt;
  s.vy = Math.max(-270, Math.min(290, s.vy));
  s.y += s.vy * dt;
  if (s.y < k.top + 30) { s.y = k.top + 30; s.vy = 0; }

  s.next -= dt;
  if (s.next <= 0) {
    s.next = Math.max(0.62, 1.35 - s.time * 0.011);
    const base = k.top + 60 + Math.random() * (270 - k.top);
    if (Math.random() < 0.34) s.spools.push({ x: k.right + 40, y: base });
    else s.rivals.push({ x: k.right + 40, base, y: base, phase: Math.random() * 6, swing: 14 + Math.random() * Math.min(46, s.time), look: RIVALS[Math.floor(Math.random() * 3)] });
  }
  for (const r of s.rivals) {
    r.x -= speed * dt;
    r.y = r.base + Math.sin(s.time * 2 + r.phase) * r.swing;
    if (!r.passed && r.x < s.x - 30) { r.passed = true; k.add(1); sound("tap"); }
  }
  for (const p of s.spools) p.x -= speed * dt;
  s.rivals = s.rivals.filter((r) => r.x > k.left - 60);
  s.spools = s.spools.filter((p) => {
    if (Math.hypot(p.x - s.x, p.y - s.y) < 38) { k.add(5); sound("good"); k.burst(p.x, p.y, SUN); return false; }
    return p.x > k.left - 40;
  });
  s.trail.unshift({ x: s.x, y: s.y });
  s.trail.length = Math.min(s.trail.length, 26);
  for (const t of s.trail) t.x -= speed * dt;

  if (s.y > 318 || s.rivals.some((r) => Math.hypot(r.x - s.x, r.y - s.y) < 34)) {
    sound("bad");
    k.burst(s.x, s.y, CORAL, 20);
    k.over();
  }
}
function kite(ctx, x, y, size, main, light, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  shape(ctx, [[0, -size], [size * 0.86, 0], [0, size], [-size * 0.86, 0]], main);
  shape(ctx, [[0, -size], [size * 0.86, 0], [0, 0]], light);
  shape(ctx, [[0, size], [-size * 0.86, 0], [0, 0]], light);
  shape(ctx, [[0, size - 2], [size * 0.3, size * 1.35], [-size * 0.3, size * 1.35]], main);
  ctx.restore();
}
function draw(k, ctx) {
  const wide = k.right - k.left;
  box(ctx, k.left, k.top, wide, k.bottom - k.top, 0, "#ffb27a");
  box(ctx, k.left, k.top, wide, 130 - k.top, 0, "#ff9c74");
  disc(ctx, 330, 208, 46, "#ffe7ad");
  for (let i = 0; i < 5; i++) {
    const x = k.left + ((((i * 190 - s.time * 16) % (wide + 160)) + wide + 160) % (wide + 160)) - 80;
    const y = k.top + 50 + ((i * 53) % 130);
    box(ctx, x, y, 96, 20, 10, "#ffcf9e");
    box(ctx, x + 22, y - 12, 44, 24, 12, "#ffcf9e");
  }
  const shift = s.time * 60;
  for (let i = Math.floor((k.left + shift) / 84); i * 84 - shift < k.right; i++) {
    const x = i * 84 - shift;
    const h = 28 + (((i * 37) % 44) + 44) % 44;
    box(ctx, x, 352 - h, 86, k.bottom - 352 + h, 0, i % 2 ? "#24336b" : "#19244e");
    if (i % 3 === 0) { box(ctx, x + 24, 352 - h - 24, 34, 24, 4, "#3b2440"); }
    box(ctx, x + 14, 352 - h + 14, 14, 16, 2, "#ffc863");
    box(ctx, x + 52, 352 - h + 14, 14, 16, 2, "#4d2340");
  }
  ctx.strokeStyle = "#fff6e6";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y + 12);
  ctx.quadraticCurveTo(s.x - 20, s.y + 120, k.left, k.bottom - 30);
  ctx.stroke();
  for (const r of s.rivals) {
    ctx.strokeStyle = "rgb(23 32 58 / 0.35)";
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.quadraticCurveTo(r.x + 30, r.y + 120, r.x + 120, k.bottom); ctx.stroke();
    kite(ctx, r.x, r.y, 24, ...r.look, -0.15);
  }
  for (const p of s.spools) {
    box(ctx, p.x - 9, p.y - 13, 18, 26, 4, CORAL);
    box(ctx, p.x - 13, p.y - 17, 26, 6, 3, INK);
    box(ctx, p.x - 13, p.y + 11, 26, 6, 3, INK);
  }
  ctx.strokeStyle = CORAL;
  ctx.lineWidth = 3;
  ctx.beginPath();
  s.trail.forEach((t, i) => { const y = t.y + 22 + Math.sin(i * 0.9 + s.time * 9) * 3; if (i) ctx.lineTo(t.x, y); else ctx.moveTo(t.x, y); });
  ctx.stroke();
  kite(ctx, s.x, s.y, 28, SUN, "#fff0b8", s.vy / 900);
}

run({
  title: "Kite Fight",
  text: "Hold to pull your kite up, let go to drop. Dodge the other kites and grab the thread spools.",
  keys: "Hold space or up arrow",
  back: "#c96a5a",
  size: () => ({ w: 480, h: 360 }),
  start, update, draw,
  down: () => (s.up = true),
  up: () => (s.up = false),
  key(_k, name, pressed) {
    if (![" ", "arrowup", "w"].includes(name)) return false;
    s.up = pressed;
  },
});
