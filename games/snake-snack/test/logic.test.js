import { expect, test } from "vitest";
import { createSnake, step, turn } from "../public/logic.js";

test("eats, grows and places new food off its body", () => {
  const g = createSnake(() => 0);
  g.food = [8, 7];
  expect(step(g)).toBe(true);
  expect(g.body).toHaveLength(4);
  expect(g.body).not.toContainEqual(g.food);
});
test("cannot reverse into itself", () => {
  const g = createSnake(() => 0);
  turn(g, "left");
  step(g);
  expect(g.body[0]).toEqual([8, 7]);
  turn(g, "up"); turn(g, "down");
  expect(g.queue).toEqual(["up"]);
});
test("may follow its own tail but not hit its body or a wall", () => {
  const g = createSnake(() => 0);
  Object.assign(g, { body: [[5, 5], [5, 6], [6, 6], [6, 5]], direction: "up", food: [0, 0] });
  turn(g, "right"); step(g);
  expect(g.over).toBe(false);
  Object.assign(g, { body: [[5, 5], [5, 6], [6, 6], [6, 5], [6, 4]], direction: "up", queue: [] });
  turn(g, "right"); step(g);
  expect(g.over).toBe(true);
  const w = createSnake(() => 0);
  for (let i = 0; i < 8; i++) step(w);
  expect(w.over).toBe(true);
});
