import { createGame, dotHeight, tap, tick } from "./logic.js";

const Hiii = window.Hiii;
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const ui = Object.fromEntries(
  ["score", "panel", "title", "text", "action", "keys"].map((id) => [id, document.getElementById(id)]),
);

const COLORS = ["#ff5a3c", "#ffb800", "#1fc7a0"];
const INK = "#17203a";
const KEYS = { a: 0, s: 1, d: 2, 1: 0, 2: 1, 3: 2, arrowleft: 0, arrowdown: 1, arrowright: 2 };
const calm = matchMedia("(prefers-reduced-motion: reduce)");

let phase = "ready"; // ready, playing, over
let game = createGame();
let best = 0;
let locked = false; // ignores taps for a moment after game over
let width = 0;
let height = 0;
const jumps = [0, 0, 0]; // 1 right after a tap, falls back to 0
const labels = []; // short texts floating up after a hit

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function start() {
  game = createGame();
  phase = "playing";
  ui.panel.hidden = true;
  ui.score.hidden = false;
  ui.score.textContent = "0";
  Hiii.gameplayStart();
}

async function finish() {
  phase = "over";
  locked = true;
  Hiii.gameplayStop();
  const record = game.score > best;
  if (record) {
    best = game.score;
    Hiii.storage.set("best", best);
  }
  await new Promise((resolve) => setTimeout(resolve, 600));
  ui.score.hidden = true;
  ui.title.textContent = String(game.score);
  ui.text.textContent = record ? "New best score!" : `Best: ${best}`;
  ui.action.textContent = "Tap to play again";
  ui.panel.hidden = false;
  locked = false;
}

function press(lane) {
  if (locked) return;
  if (phase !== "playing") return start();
  const result = tap(game, lane);
  if (result === "ignored") return;
  jumps[lane] = 1;
  if (result === "early") return;
  ui.score.textContent = String(game.score);
  labels.push({ lane, text: result === "perfect" ? "+2" : "+1", age: 0 });
}

function layout() {
  const stage = Math.min(width, 640);
  const gap = stage / 3;
  const body = Math.min(gap * 0.5, height * 0.16);
  const bodyHeight = Math.min(body * 1.7, height * 0.27);
  return {
    x: (lane) => width / 2 + (lane - 1) * gap,
    body,
    bodyHeight,
    radius: body * 0.42,
    head: height - bodyHeight - height * 0.06,
    rise: height * 0.5,
  };
}

function drawCharacter(lane, l) {
  const { active } = game.lanes[lane];
  const x = l.x(lane);
  const lift = calm.matches ? 0 : jumps[lane] * height * 0.03;
  const top = l.head - lift;
  const missed = phase === "over" && game.missed === lane;
  const awake = active || phase !== "playing";

  ctx.globalAlpha = awake ? 1 : 0.45;
  ctx.fillStyle = COLORS[lane];
  ctx.beginPath();
  ctx.roundRect(x - l.body / 2, top, l.body, l.bodyHeight, l.body * 0.32);
  ctx.fill();

  // Face
  const eyeY = top + l.bodyHeight * 0.32;
  const eye = l.body * 0.075;
  ctx.strokeStyle = ctx.fillStyle = INK;
  ctx.lineWidth = l.body * 0.055;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    const ex = x + side * l.body * 0.18;
    ctx.beginPath();
    if (awake && !missed) {
      ctx.arc(ex, eyeY, eye, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(ex - eye, eyeY);
      ctx.lineTo(ex + eye, eyeY);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  const mouthY = eyeY + l.bodyHeight * 0.17;
  if (missed) ctx.arc(x, mouthY + eye * 1.6, l.body * 0.12, Math.PI * 1.15, Math.PI * 1.85);
  else if (awake) ctx.arc(x, mouthY - eye, l.body * 0.13, Math.PI * 0.15, Math.PI * 0.85);
  else ctx.arc(x, mouthY, eye * 0.7, 0, Math.PI * 2);
  ctx.stroke();

  // Dot
  const bouncing = phase !== "ready" && active;
  const h = bouncing ? dotHeight(game.lanes[lane]) : 0;
  const rest = l.head - l.radius * 1.12;
  const y = h >= 0 ? rest - h * l.rise - (bouncing ? 0 : lift) : rest - h * l.rise * 1.6;
  ctx.fillStyle = COLORS[lane];
  ctx.beginPath();
  // A missed dot slides off to the side instead of falling through the body.
  ctx.arc(x + (h < 0 ? Math.min(1, -h * 2) * l.body * 0.8 : 0), y, l.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLabels(l) {
  ctx.textAlign = "center";
  ctx.font = `800 ${Math.round(l.body * 0.36)}px ui-rounded, "Segoe UI", system-ui, sans-serif`;
  for (const label of labels) {
    ctx.globalAlpha = Math.max(0, 1 - label.age / 0.6);
    ctx.fillStyle = "#fff";
    ctx.fillText(label.text, l.x(label.lane) + l.body * 0.8, l.head - label.age * height * 0.12);
  }
  ctx.globalAlpha = 1;
}

let last = performance.now();
function frame(now) {
  // A hidden tab stops the frames. The cap means the game resumes instead of jumping ahead.
  const seconds = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (phase === "playing") {
    tick(game, seconds);
    if (game.over) finish();
  }
  jumps.forEach((value, i) => (jumps[i] = Math.max(0, value - seconds * 6)));
  labels.forEach((label) => (label.age += seconds));
  while (labels[0]?.age > 0.6) labels.shift();

  ctx.clearRect(0, 0, width, height);
  const l = layout();
  for (let lane = 0; lane < 3; lane++) drawCharacter(lane, l);
  drawLabels(l);
  requestAnimationFrame(frame);
}

addEventListener("resize", resize);
addEventListener("pointerdown", (event) => {
  const stage = Math.min(width, 640);
  const lane = Math.floor((event.clientX - (width - stage) / 2) / (stage / 3));
  press(Math.max(0, Math.min(2, lane)));
});
addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key in KEYS) press(KEYS[key]);
  else if ((key === " " || key === "enter") && phase !== "playing") press(0);
  else return;
  event.preventDefault();
});

resize();
requestAnimationFrame(frame);
await Hiii.init();
best = Number(await Hiii.storage.get("best")) || 0;
