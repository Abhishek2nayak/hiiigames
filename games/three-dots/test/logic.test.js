import { expect, test } from "vitest";
import { COOLDOWN, LATE, createGame, tap, tick } from "../public/logic.js";

const game = () => createGame(() => 0.5);
const land = (g, i) => tick(g, g.lanes[i].duration - g.lanes[i].time);

test("starts with one dot", () => {
  expect(game().lanes.map((l) => l.active)).toEqual([true, false, false]);
});

test("a tap on landing is perfect and relaunches the dot", () => {
  const g = game();
  land(g, 0);
  expect(tap(g, 0)).toBe("perfect");
  expect(g.score).toBe(2);
  expect(g.lanes[0].time).toBe(0);
});

test("a slightly early tap is a normal hit", () => {
  const g = game();
  tick(g, g.lanes[0].duration - 0.1);
  expect(tap(g, 0)).toBe("hit");
  expect(g.score).toBe(1);
});

test("tapping far too early costs a short cooldown, so mashing fails", () => {
  const g = game();
  expect(tap(g, 0)).toBe("early");
  expect(tap(g, 0)).toBe("ignored");
  tick(g, COOLDOWN);
  expect(tap(g, 0)).toBe("early");
});

test("missing a dot ends the game", () => {
  const g = game();
  land(g, 0);
  tick(g, LATE + 0.01);
  expect(g).toMatchObject({ over: true, missed: 0 });
  expect(tap(g, 0)).toBe("ignored");
});

test("the second dot joins at 6 points", () => {
  const g = game();
  for (let i = 0; i < 3; i++) {
    land(g, 0);
    tap(g, 0);
  }
  expect(g.score).toBe(6);
  expect(g.lanes.map((l) => l.active)).toEqual([true, true, false]);
});
