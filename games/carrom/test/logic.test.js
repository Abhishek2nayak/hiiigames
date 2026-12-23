import { expect, test } from "vitest";
import { createStriker, createTable, moving, simulate } from "../public/logic.js";

test("a hit moves the coins, and everything stops inside the board", () => {
  const striker = { ...createStriker(), vy: -700 };
  const pieces = [...createTable(), striker];
  const sunk = [];
  for (let i = 0; i < 400 && moving(pieces); i++) sunk.push(...simulate(pieces, 0.02));
  expect(moving(pieces)).toBe(false);
  expect(pieces.length + sunk.length).toBe(8);
  for (const p of pieces) {
    expect(p.x).toBeGreaterThanOrEqual(p.r - 0.01);
    expect(p.x).toBeLessThanOrEqual(400 - p.r + 0.01);
  }
  expect(Math.hypot(striker.x - 200, striker.y - 330)).toBeGreaterThan(20);
});
test("a coin sent to the corner is pocketed", () => {
  const coin = { x: 60, y: 60, r: 11, m: 1, vx: -300, vy: -300, kind: "white" };
  const pieces = [coin];
  let sunk = [];
  for (let i = 0; i < 50; i++) sunk = sunk.concat(simulate(pieces, 0.02));
  expect(sunk).toEqual([coin]);
});
