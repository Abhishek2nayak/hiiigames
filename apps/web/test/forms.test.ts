import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type Form, receiveForm } from "../../../deploy/cloudflare/forms.ts";
import { compose, type Connection, type Mail, sendMail } from "../../../deploy/cloudflare/gmail.ts";

const account = { user: "team@gmail.example", password: "abcdefghijklmnop" };
const mail: Mail = { to: "inbox@example.com", replyTo: "asha@example.com", subject: "Message from Asha", text: "Hello\n.\nBye" };

/** Answers like Gmail does. `answers` replaces what it says to one command; null is silence. */
function fakeGmail(answers: Record<string, string | null> = {}) {
  const lines: string[] = [];
  let closed = false;
  let out!: ReadableStreamDefaultController<Uint8Array>;
  let rest = "";
  let inMessage = false;
  const say = (text: string | null | undefined) => { if (text) for (const part of text.match(/[^]{1,7}/g)!) out.enqueue(new TextEncoder().encode(part)); };
  const usual: Record<string, string> = { hello: "220 ready\r\n", EHLO: "250-gmail at your service\r\n250-SIZE 35882577\r\n250 SMTPUTF8\r\n", AUTH: "235 2.7.0 Accepted\r\n", MAIL: "250 OK\r\n", RCPT: "250 OK\r\n", DATA: "354 Go ahead\r\n", ".": "250 OK\r\n", QUIT: "221 bye\r\n" };
  const answer = (to: string) => say(to in answers ? answers[to] : usual[to]);
  const connection: Connection = {
    readable: new ReadableStream({ start(controller) { out = controller; answer("hello"); } }),
    writable: new WritableStream({
      write(chunk) {
        rest += new TextDecoder().decode(chunk);
        for (let end; (end = rest.indexOf("\r\n")) >= 0; rest = rest.slice(end + 2)) {
          const line = rest.slice(0, end);
          lines.push(line);
          if (inMessage && line !== ".") continue;
          inMessage = line === "DATA";
          answer(line.split(" ")[0]!);
        }
      },
    }),
    async close() { closed = true; },
  };
  return { connection, lines, isClosed: () => closed };
}
const decode = (text: string) => Buffer.from(text, "base64").toString();
const subject = (message: string) => [...message.matchAll(/=\?UTF-8\?B\?(.*?)\?=/g)].map((m) => decode(m[1]!)).join("");

test("a message goes out the way Gmail wants it", async () => {
  const gmail = fakeGmail();
  await sendMail(gmail.connection, account, mail);
  const start = gmail.lines.indexOf("DATA");
  expect(gmail.lines.slice(0, start)).toEqual(["EHLO hiiigames", expect.stringMatching(/^AUTH PLAIN /), "MAIL FROM:<team@gmail.example>", "RCPT TO:<inbox@example.com>"]);
  expect(decode(gmail.lines[1]!.slice("AUTH PLAIN ".length))).toBe("\0team@gmail.example\0abcdefghijklmnop");
  const message = gmail.lines.slice(start + 1, -2);
  expect(message).toContain("Reply-To: <asha@example.com>");
  expect(decode(message.slice(message.indexOf("")).join(""))).toBe(mail.text);
  expect(gmail.lines.slice(-2)).toEqual([".", "QUIT"]);
  expect(gmail.isClosed()).toBe(true);
});

test("a refused password, a refused message and silence are all failures", async () => {
  const wrong = fakeGmail({ AUTH: "535-5.7.8 Not accepted\r\n535 5.7.8 BadCredentials\r\n" });
  await expect(sendMail(wrong.connection, account, mail)).rejects.toThrow("535");
  expect(wrong.lines).toHaveLength(2);
  expect(wrong.isClosed()).toBe(true);
  await expect(sendMail(fakeGmail({ ".": "550 5.4.5 Daily user sending limit exceeded\r\n" }).connection, account, mail)).rejects.toThrow("Daily user sending limit");
  const silent = fakeGmail({ RCPT: null });
  await expect(sendMail(silent.connection, account, mail, 50)).rejects.toThrow("too long");
  expect(silent.isClosed()).toBe(true);
});

test("typed text cannot add headers, and every alphabet survives", () => {
  const name = "Asha\r\nBcc: everyone@example.com 🎳 आशा and a rather long name on top of that";
  const message = compose({ ...mail, subject: name }, account.user);
  const headers = message.slice(0, message.indexOf("\r\n\r\n"));
  expect(headers).not.toMatch(/Bcc/);
  expect(subject(headers)).toBe(name);
  for (const line of message.split("\r\n")) expect(line.length).toBeLessThanOrEqual(76 + "Subject: ".length);
});

const good = { name: "Asha", email: "asha@example.com", message: "The tea game stops at level 3" };
const claim = { name: "Asha", email: "asha@example.com", game: "https://hiii.example/game/tea-stop?x=1", work: "The cups are from my own drawing", truthful: "on" };
let verdict: Record<string, unknown>;
const asked = vi.fn(async (_url: string, _options: { body: URLSearchParams }) => Response.json(verdict));

beforeEach(() => {
  for (const [name, value] of Object.entries({ SITE_ORIGIN: "https://hiii.example", GMAIL_USER: account.user, GMAIL_APP_PASSWORD: account.password, TURNSTILE_SECRET: "secret" })) vi.stubEnv(name, value);
  vi.stubGlobal("fetch", asked);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  verdict = { success: true, hostname: "hiii.example" };
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); asked.mockClear(); });

async function submit(form: Form, body: unknown, { token = "answer", send = vi.fn(async (_mail: Omit<Mail, "to">) => {}) } = {}) {
  verdict = { action: form, ...verdict };
  const request = new Request(`https://hiii.example/api/v1/${form}`, { method: "POST", body: JSON.stringify(body), headers: { "CF-Connecting-IP": "203.0.113.9", ...(token ? { "x-captcha-response": token } : {}) } });
  const response = await receiveForm(form, request, { send, findGame: async (slug) => (slug === "tea-stop" ? { slug, title: "Tea Stop" } : null) });
  return { status: response.status, json: await response.json() as { error?: { code: string; message: string } }, sent: send.mock.calls.map(([m]) => m) };
}

test("both forms become an email that can be answered", async () => {
  const contact = await submit("contact", good);
  expect(contact.status).toBe(201);
  expect(contact.sent).toEqual([{ replyTo: "asha@example.com", subject: "Message from Asha", text: expect.stringContaining(good.message) }]);
  expect(Object.fromEntries(asked.mock.calls[0]![1].body)).toEqual({ secret: "secret", response: "answer", remoteip: "203.0.113.9" });

  verdict = { success: true, hostname: "hiii.example" };
  const takedown = await submit("takedowns", claim);
  expect(takedown.status).toBe(201);
  expect(takedown.sent[0]).toMatchObject({ subject: "Copyright claim: Tea Stop, by Asha", text: expect.stringContaining("https://hiii.example/game/tea-stop\n") });
});

test("nothing is sent without a fresh answer from the bot check", async () => {
  const refused = { status: 403, json: { error: { code: "VERIFICATION_FAILED" } }, sent: [] };
  expect(await submit("contact", good, { token: "" })).toMatchObject(refused);
  expect(asked).not.toHaveBeenCalled();
  for (const answer of [{ success: false, hostname: "hiii.example" }, { success: true, hostname: "elsewhere.example" }, { success: true, hostname: "hiii.example", action: "signup" }]) {
    verdict = answer;
    expect(await submit("contact", good)).toMatchObject(refused);
  }
  asked.mockRejectedValueOnce(new Error("offline"));
  expect(await submit("contact", good)).toMatchObject(refused);
});

test.each<[string, Form, unknown, number]>([
  ["a second address", "contact", { ...good, email: "a@example.com, b@example.com" }, 400],
  ["a header in the address", "contact", { ...good, email: "a@example.com\r\nBcc: b@example.com" }, 400],
  ["an address without a domain", "contact", { ...good, email: "asha@home" }, 400],
  ["an empty message", "contact", { ...good, message: "   " }, 400],
  ["a message that is too long", "contact", { ...good, message: "a".repeat(3001) }, 400],
  ["something other than text", "contact", { ...good, name: ["Asha"] }, 400],
  ["no form at all", "contact", null, 400],
  ["an unticked claim", "takedowns", { ...claim, truthful: undefined }, 400],
  ["an unknown game", "takedowns", { ...claim, game: "no-such-game" }, 404],
])("%s is refused", async (_name, form, body, status) => {
  expect(await submit(form, body)).toMatchObject({ status, json: { error: { message: expect.any(String) } }, sent: [] });
});

test("the visitor hears about it when the email cannot go out", async () => {
  expect(await submit("contact", good, { send: vi.fn(async () => { throw new Error("Gmail answered 535 secret details"); }) })).toMatchObject({ status: 502, json: { error: { code: "not_sent", message: expect.not.stringContaining("535") } } });
  vi.stubEnv("GMAIL_APP_PASSWORD", "");
  expect(await submit("contact", good)).toMatchObject({ status: 503, sent: [] });
});
