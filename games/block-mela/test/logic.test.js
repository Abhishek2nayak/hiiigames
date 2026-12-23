import { expect, test } from "vitest";
import { canPlace, createBoard, fits, place } from "../public/logic.js";

test("pieces must be inside the board and on free cells", () => {
  const b = createBoard();
  expect(fits(b, [[0, 0], [1, 0]], 6, 0)).toBe(true);
  expect(fits(b, [[0, 0], [1, 0]], 7, 0)).toBe(false);
  expect(fits(b, [[0, 0]], 0, 8)).toBe(false);
  b[0][0] = 1;
  expect(fits(b, [[0, 0]], 0, 0)).toBe(false);
});
test("a row and a column clear together and score more", () => {
  const b = createBoard();
  for (let i = 1; i < 8; i++) { b[0][i] = 2; b[i][0] = 2; }
  const r = place(b, { cells: [[0, 0]], color: 1 }, 0, 0);
  expect(r).toMatchObject({ lines: 2, points: 41 });
  expect(r.cleared).toHaveLength(15);
  expect(b.flat().some(Boolean)).toBe(false);
});
test("detects when nothing fits", () => {
  const b = createBoard().map((row) => row.fill(1));
  expect(canPlace(b, [[0, 0]])).toBe(false);
  b[3][3] = 0;
  expect(canPlace(b, [[0, 0]])).toBe(true);
  expect(canPlace(b, [[0, 0], [1, 0]])).toBe(false);
});
