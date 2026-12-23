import { CORAL, INK, box, disc, run, sound } from "./kit.js";
import { POCKETS, createStriker, createTable, moving, simulate } from "./logic.js";

const POINTS = { white: 10, black: 5, queen: 25 };
const COLORS = { white: ["#f7ecd6", "#d9c6a0"], black: ["#3a3240", "#1f1a26"], queen: [CORAL, "#c63a22"], striker: ["#4aa8ff", "#1f6fbd"] };
let coins, striker, strikes, aim, sliding, busy;

const all = () => [...coins, striker];
function start() {
  coins = createTable();
  striker = createStriker();
  strikes = 10;
  aim = null;
  sliding = busy = false;
}
/** After a shot: put the striker back, or finish the round. */
function settle(k) {
  busy = false;
  striker = createStriker();
  if (!coins.length) {
    k.add(strikes * 10);
    sound("great");
    return k.over("Board cleared");
  }
  if (!strikes) k.over();
}
function shoot() {
  const power = Math.hypot(aim.x, aim.y);
  if (power < 12) return (aim = null);
  const speed = (Math.min(power, 110) / 110) * 1050;
  striker.vx = (-aim.x / power) * speed;
  striker.vy = (-aim.y / power) * speed;
  strikes--;
  busy = true;
  aim = null;
  sound("tap");
}

run({
  title: "Carrom",
  text: "Slide the blue striker along its line. Then pull back from it and let go to shoot.",
  back: "#5a2f1c",
  size: () => ({ w: 440, h: 440 }),
  start,
  update(k, dt) {
    k.info(`${strikes} ${strikes === 1 ? "strike" : "strikes"} left`);
    if (!busy) return;
    const pieces = all();
    for (const p of simulate(pieces, dt)) {
      coins = coins.filter((c) => c !== p);
      if (p.kind === "striker") { Object.assign(striker, { x: -999, y: -999, vx: 0, vy: 0 }); k.add(-Math.min(5, k.score)); sound("bad"); }
      else { k.add(POINTS[p.kind]); k.burst(p.x + 20, p.y + 20, COLORS[p.kind][0]); sound("good"); }
    }
    if (!moving(coins) && !striker.vx && !striker.vy) settle(k);
  },
  draw(_k, ctx) {
    box(ctx, 0, 0, 440, 440, 18, "#7a4324");
    box(ctx, 20, 20, 400, 400, 6, "#eccb93");
    ctx.save();
    ctx.translate(20, 20);
    ctx.strokeStyle = "#a35a34";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(200, 200); ctx.rotate((i * Math.PI) / 2); ctx.translate(-200, -200);
      ctx.beginPath(); ctx.moveTo(84, 317); ctx.lineTo(316, 317); ctx.moveTo(84, 343); ctx.lineTo(316, 343); ctx.stroke();
      disc(ctx, 84, 330, 13, "#c8452f"); disc(ctx, 316, 330, 13, "#c8452f");
      ctx.beginPath(); ctx.moveTo(60, 340); ctx.lineTo(118, 282); ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(200, 200, 52, 0, 7); ctx.stroke();
    for (const [x, y] of POCKETS) disc(ctx, x, y, 19, "#26160e");
    if (aim) {
      const power = Math.min(110, Math.hypot(aim.x, aim.y));
      const angle = Math.atan2(-aim.y, -aim.x);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.setLineDash([2, 9]); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(striker.x, striker.y); ctx.lineTo(striker.x + Math.cos(angle) * power * 2, striker.y + Math.sin(angle) * power * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const p of all()) {
      const [face, edge] = COLORS[p.kind];
      disc(ctx, p.x, p.y + 2, p.r, "rgb(60 30 10 / 0.3)");
      disc(ctx, p.x, p.y, p.r, edge); disc(ctx, p.x, p.y, p.r - 2.5, face);
      ctx.strokeStyle = edge; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, 7); ctx.stroke();
    }
    ctx.restore();
  },
  down(_k, x, y) {
    if (busy) return;
    const near = Math.hypot(x - 20 - striker.x, y - 20 - striker.y) < 34;
    if (near) aim = { x: 0, y: 0 };
    else if (Math.abs(y - 350) < 40) sliding = true;
  },
  move(_k, x, y) {
    if (sliding) striker.x = Math.max(98, Math.min(302, x - 20));
    if (aim) aim = { x: x - 20 - striker.x, y: y - 20 - striker.y };
  },
  up() {
    sliding = false;
    if (aim) shoot();
  },
  key(_k, name, pressed) {
    if (name !== "arrowleft" && name !== "arrowright") return false;
    if (pressed && !busy) striker.x = Math.max(98, Math.min(302, striker.x + (name === "arrowleft" ? -12 : 12)));
  },
});
