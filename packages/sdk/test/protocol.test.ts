import { expect, test } from "vitest";
import { parseGameMessage } from "../src/protocol.ts";

test("accepts known messages and drops extra fields", () => {
  expect(parseGameMessage({ type: "loaded", html: "<script>" })).toEqual({ type: "loaded" });
  expect(parseGameMessage({ type: "ad", id: 3, kind: "rewarded", x: 1 })).toEqual({
    type: "ad",
    id: 3,
    kind: "rewarded",
  });
});

test.each([
  null,
  "loaded",
  {},
  { type: "constructor" },
  { type: "ad", id: "1", kind: "rewarded" },
  { type: "ad", id: 1, kind: "video" },
])("rejects %j", (message) => {
  expect(parseGameMessage(message)).toBeNull();
});
