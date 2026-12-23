import { expect, test } from "vitest";
import { WORDS, check, wordOfDay } from "../public/logic.js";

test("marks repeated letters only as often as they occur", () => {
  expect(check("sleep", "eagle")).toEqual(["miss", "near", "near", "near", "miss"]);
  expect(check("apple", "apple")).toEqual(Array(5).fill("hit"));
  expect(check("geese", "eagle")).toEqual(["near", "near", "miss", "miss", "hit"]);
});
test("every word comes up once before any repeats", () => {
  const seen = new Set();
  for (let i = 0; i < WORDS.length; i++) seen.add(wordOfDay(new Date(2027, 0, 1 + i)).word);
  expect(seen.size).toBe(WORDS.length);
});
