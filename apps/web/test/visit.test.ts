import { expect, test } from "vitest";
import { visitAfter } from "../lib/visit.ts";

test("a visit begins after half an hour away, or on a new day", () => {
  const at = (time: string) => Date.parse(`2026-12-28T${time}:00Z`);
  expect(visitAfter(0, at("10:00"))).toEqual({ firstToday: true });
  expect(visitAfter(at("10:00"), at("10:29"))).toBeNull();
  expect(visitAfter(at("10:00"), at("10:31"))).toEqual({ firstToday: false });
  expect(visitAfter(at("23:59"), at("23:59") + 2 * 60_000)).toEqual({ firstToday: true });
});
