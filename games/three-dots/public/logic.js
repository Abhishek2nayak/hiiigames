/** Rules of Three Dots. No drawing and no browser APIs, so they can be tested directly. */

export const EARLY = 0.2; // seconds before landing when a tap already counts
export const LATE = 0.14; // seconds after landing when a tap still counts
export const PERFECT = 0.055;
export const COOLDOWN = 0.28;
const UNLOCK_AT = [0, 6, 18];

export function createGame(random = Math.random) {
  const lanes = UNLOCK_AT.map(() => ({ active: false, time: 0, duration: 0, cooldown: 0 }));
  const game = { score: 0, over: false, missed: -1, lanes, random };
  unlock(game);
  return game;
}

function launch(game, lane) {
  const base = Math.max(0.8, 1.5 - game.score * 0.01);
  lane.active = true;
  lane.time = 0;
  lane.duration = base * (0.85 + game.random() * 0.3);
}

function unlock(game) {
  game.lanes.forEach((lane, i) => {
    if (!lane.active && game.score >= UNLOCK_AT[i]) launch(game, lane);
  });
}

export function tick(game, seconds) {
  if (game.over) return;
  game.lanes.forEach((lane, i) => {
    lane.cooldown = Math.max(0, lane.cooldown - seconds);
    if (!lane.active) return;
    lane.time += seconds;
    if (!game.over && lane.time > lane.duration + LATE) {
      game.over = true;
      game.missed = i;
    }
  });
}

/** Returns "perfect", "hit", "early" or "ignored". */
export function tap(game, index) {
  const lane = game.lanes[index];
  if (!lane || game.over || !lane.active || lane.cooldown > 0) return "ignored";
  const offset = lane.time - lane.duration;
  if (offset < -EARLY) {
    lane.cooldown = COOLDOWN;
    return "early";
  }
  const perfect = Math.abs(offset) <= PERFECT;
  game.score += perfect ? 2 : 1;
  launch(game, lane);
  unlock(game);
  return perfect ? "perfect" : "hit";
}

/** Height of the dot: 0 on the head, 1 at the top, negative once it has been missed. */
export function dotHeight(lane) {
  const p = lane.time / lane.duration;
  return 4 * p * (1 - p);
}
