import { expect, test } from "vitest";
import { render } from "../src/email.ts";

test("typed text cannot add its own HTML to an email", () => {
  const { html, plain } = render({ subject: "Hi", text: ["<img src=x onerror=alert(1)>"], button: { label: "Go", url: "https://a.example/?a=1&b=2" } });
  expect(html).not.toContain("<img");
  expect(html).toContain("a=1&#38;b=2");
  expect(plain).toContain("https://a.example/?a=1&b=2");
});
