import { INK, SUN, box, disc, run, sound } from "./kit.js";
import { DIRECTIONS, SIZE, createSnake, step, turn } from "./logic.js";

const CELL = 26;
const KEYS = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
let game, wait, from, tongue;

const center = ([x, y]) => [5 + x * CELL + CELL / 2, 5 + y * CELL + CELL / 2];

run({
  title: "Snake Snack",
  text: "Swipe to turn. Eat the oranges, stay off the walls and your own tail.",
  keys: "Arrow keys or W, A, S, D",
  back: "#1d4a3c",
  size: () => ({ w: 400, h: 400 }),
  start() { game = createSnake(); wait = 0; from = null; tongue = 0; },
  update(k, dt) {
    tongue += dt;
    wait += dt;
    const pace = Math.max(0.075, 0.16 - game.body.length * 0.0018);
    if (wait < pace) return;
    wait -= pace;
    if (step(game)) { k.add(1); sound("good"); k.burst(...center(game.body[0]), SUN, 8); }
    if (game.over) { sound("bad"); k.over(); }
  },
  draw(_k, ctx) {
    box(ctx, 0, 0, 400, 400, 14, "#123429");
    for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) if ((x + y) % 2) box(ctx, 5 + x * CELL, 5 + y * CELL, CELL, CELL, 0, "#174033");
    if (game.food) {
      const [x, y] = center(game.food);
      disc(ctx, x, y, 11, "#f39a1d");
      for (const [a, b] of [[-4, -3], [3, -5], [5, 3], [-2, 5]]) disc(ctx, x + a, y + b, 1.8, "#ffd27a");
    }
    ctx.lineJoin = ctx.lineCap = "round";
    const path = (width, color, dash = []) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath();
      game.body.forEach((c, i) => (i ? ctx.lineTo(...center(c)) : ctx.moveTo(...center(c))));
      ctx.stroke(); ctx.setLineDash([]);
    };
    path(21, "#58c26b");
    path(7, SUN, [1, 17]);
    const [x, y] = center(game.body[0]);
    const [dx, dy] = DIRECTIONS[game.direction];
    if (tongue % 1.6 < 0.35) box(ctx, x + dx * 16 - 2, y + dy * 16 - 2, 4 + Math.abs(dx) * 4, 4 + Math.abs(dy) * 4, 2, "#ff5a3c");
    disc(ctx, x, y, 13, "#6fd481");
    for (const side of [-1, 1]) {
      const ex = x + dx * 4 + dy * side * 6;
      const ey = y + dy * 4 + dx * side * 6;
      disc(ctx, ex, ey, 4, "#fff");
      disc(ctx, ex + dx, ey + dy, 2, INK);
    }
  },
  down: (_k, x, y) => (from = [x, y]),
  move(_k, x, y) {
    if (!from) return;
    const dx = x - from[0];
    const dy = y - from[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    turn(game, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    from = [x, y];
  },
  up: () => (from = null),
  key(_k, name, pressed) {
    if (!KEYS[name]) return false;
    if (pressed) turn(game, KEYS[name]);
  },
});
