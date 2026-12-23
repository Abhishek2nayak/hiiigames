/**
 * Shared shell for our own canvas games: sizing, input, score, sound, pause and saving.
 * A game passes hooks to run(); positions are in its own design units.
 */
const Hiii = window.Hiii;
const $ = (id) => document.getElementById(id);

export const INK = "#17203a";
export const CORAL = "#ff5a3c";
export const SUN = "#ffb800";
export const MINT = "#1fc7a0";
export const SKY = "#4aa8ff";

let audio;
let soundOn = true;
const NOTES = {
  tap: [[520, 0.05]],
  good: [[660, 0.07], [880, 0.1]],
  great: [[660, 0.06], [880, 0.06], [1180, 0.14]],
  bad: [[220, 0.12], [160, 0.2]],
};

/** Plays a short beep. Browsers only allow sound after the first tap, which run() waits for. */
export function sound(name) {
  if (!soundOn || !audio) return;
  let at = audio.currentTime;
  for (const [frequency, length] of NOTES[name]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length);
    at += length;
  }
}

export function box(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
export function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
export function shape(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
export function text(ctx, value, x, y, size, color, align = "center") {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.font = `600 ${size}px ui-rounded, "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(value, x, y);
}

/**
 * hooks: title, text, keys, back, size(aspect) -> {w,h}, start(k), update(k, dt), draw(k, ctx),
 * and optionally down/move/up(k, x, y) and key(k, name, pressed).
 */
export async function run(hooks) {
  const canvas = $("stage");
  const ctx = canvas.getContext("2d");
  const sparks = [];
  let playing = false;
  let rounds = 0;
  let ratio = 1;
  let scale = 1;

  const k = {
    score: 0,
    best: 0,
    // Visible area in design units. The design box itself is 0..w, 0..h.
    w: 0, h: 0, left: 0, top: 0, right: 0, bottom: 0,
    add(points) {
      k.score += points;
      $("score").textContent = k.score;
    },
    info(value) {
      if ($("info").textContent !== value) $("info").textContent = value;
    },
    burst(x, y, color, count = 10) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 140;
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.5, color });
      }
    },
    /** Ends the round. `title` replaces the score as the headline when given. */
    async over(title) {
      if (!playing) return;
      playing = false;
      Hiii.gameplayStop();
      const record = k.score > k.best;
      if (record) {
        k.best = k.score;
        Hiii.storage.set("best", k.best);
      }
      await new Promise((resolve) => setTimeout(resolve, 700));
      $("title").textContent = title ?? `${k.score} ${k.score === 1 ? "point" : "points"}`;
      $("text").textContent = record ? "New best score" : `Best: ${k.best}`;
      $("action").textContent = "Play again";
      $("panel").hidden = false;
    },
  };

  function resize() {
    ratio = Math.min(devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || 1;
    const ch = canvas.clientHeight || 1;
    canvas.width = cw * ratio;
    canvas.height = ch * ratio;
    Object.assign(k, hooks.size(cw / ch));
    scale = Math.min(cw / k.w, ch / k.h);
    k.left = -(cw / scale - k.w) / 2;
    k.right = k.w - k.left;
    k.top = -(ch / scale - k.h) / 2;
    k.bottom = k.h - k.top;
    hooks.resize?.(k);
  }

  async function begin() {
    if (playing) return;
    audio ??= new AudioContext();
    $("panel").hidden = true;
    if (rounds++ && rounds % 3 === 0) await Hiii.ads.interstitial();
    k.score = 0;
    k.add(0);
    sparks.length = 0;
    hooks.start(k);
    playing = true;
    Hiii.gameplayStart();
    canvas.focus();
  }

  let last = 0;
  function frame(now) {
    // Capped, so coming back to a hidden tab resumes the game instead of jumping ahead.
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    if (playing) hooks.update?.(k, dt);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale * ratio, 0, 0, scale * ratio, -k.left * scale * ratio, -k.top * scale * ratio);
    hooks.draw(k, ctx);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      disc(ctx, s.x, s.y, s.life * 8, s.color);
    }
    requestAnimationFrame(frame);
  }

  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) / scale + k.left, (event.clientY - rect.top) / scale + k.top];
  };
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    if (playing) hooks.down?.(k, ...point(event));
  });
  canvas.addEventListener("pointermove", (event) => playing && hooks.move?.(k, ...point(event)));
  for (const type of ["pointerup", "pointercancel"]) {
    canvas.addEventListener(type, (event) => playing && hooks.up?.(k, ...point(event)));
  }
  addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLButtonElement || event.repeat) return;
    if (!playing) {
      // Lets keyboard players start without reaching for the mouse.
      if (!$("panel").hidden && (event.key === " " || event.key === "Enter")) begin();
      return;
    }
    if (!hooks.key) return;
    if (hooks.key(k, event.key.toLowerCase(), true) !== false) event.preventDefault();
  });
  addEventListener("keyup", (event) => playing && hooks.key?.(k, event.key.toLowerCase(), false));
  addEventListener("resize", resize);

  document.title = hooks.title;
  document.body.style.setProperty("--back", hooks.back);
  canvas.tabIndex = -1;
  canvas.style.outline = "none";
  $("title").textContent = hooks.title;
  $("text").textContent = hooks.text;
  $("keys").textContent = hooks.keys ?? "";
  $("action").onclick = begin;
  $("sound").onclick = () => {
    soundOn = !soundOn;
    $("sound").textContent = soundOn ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", soundOn);
    Hiii.storage.set("sound", soundOn);
    canvas.focus();
  };

  resize();
  hooks.start(k);
  requestAnimationFrame(frame);
  await Hiii.init();
  k.best = Number(await Hiii.storage.get("best")) || 0;
  if ((await Hiii.storage.get("sound")) === false) $("sound").click();
}
