/** Carrom physics on a 400 x 400 board. */
export const BOARD = 400;
export const POCKETS = [[20, 20], [380, 20], [20, 380], [380, 380]];
const POCKET_RADIUS = 19;
const FRICTION = 165;

export function createTable() {
  const coins = [{ x: 200, y: 200, r: 11, kind: "queen" }];
  for (let i = 0; i < 6; i++) coins.push({ x: 200 + Math.cos((i * Math.PI) / 3) * 23, y: 200 + Math.sin((i * Math.PI) / 3) * 23, r: 11, kind: i % 2 ? "black" : "white" });
  return coins.map((c) => ({ ...c, vx: 0, vy: 0, m: 1 }));
}
export const createStriker = (x = 200) => ({ x, y: 330, r: 15, vx: 0, vy: 0, m: 1.7, kind: "striker" });
export const moving = (pieces) => pieces.some((p) => p.vx || p.vy);

/** Advances the table and returns the pieces that fell into a pocket. */
export function simulate(pieces, seconds) {
  const steps = Math.max(1, Math.ceil(seconds / 0.002));
  const dt = seconds / steps;
  const sunk = [];
  for (let n = 0; n < steps; n++) {
    for (const p of pieces) {
      const speed = Math.hypot(p.vx, p.vy);
      if (!speed) continue;
      const next = Math.max(0, speed - FRICTION * dt);
      p.vx *= next / speed;
      p.vy *= next / speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.8; }
      if (p.x > BOARD - p.r) { p.x = BOARD - p.r; p.vx = -Math.abs(p.vx) * 0.8; }
      if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) * 0.8; }
      if (p.y > BOARD - p.r) { p.y = BOARD - p.r; p.vy = -Math.abs(p.vy) * 0.8; }
    }
    for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) collide(pieces[i], pieces[j]);
    for (let i = pieces.length - 1; i >= 0; i--) {
      if (POCKETS.some(([x, y]) => Math.hypot(pieces[i].x - x, pieces[i].y - y) < POCKET_RADIUS)) sunk.push(...pieces.splice(i, 1));
    }
  }
  return sunk;
}

function collide(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || 0.001;
  const overlap = a.r + b.r - distance;
  if (overlap <= 0) return;
  const nx = dx / distance;
  const ny = dy / distance;
  const total = a.m + b.m;
  a.x -= (nx * overlap * b.m) / total;
  a.y -= (ny * overlap * b.m) / total;
  b.x += (nx * overlap * a.m) / total;
  b.y += (ny * overlap * a.m) / total;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return;
  const impulse = (1.92 * closing) / total;
  a.vx -= impulse * b.m * nx;
  a.vy -= impulse * b.m * ny;
  b.vx += impulse * a.m * nx;
  b.vy += impulse * a.m * ny;
}
