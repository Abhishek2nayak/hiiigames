import { api, getUser } from "@hiii/ui/client";
import { beforeEach, expect, test, vi } from "vitest";

const asha = { id: "1", name: "Asha", email: "asha@example.com", role: "player", twoFactorEnabled: false };
const session = () => Response.json({ user: asha });
let answers: (() => Response | Promise<Response>)[] = [];

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
  vi.stubGlobal("fetch", async () => answers.shift()!());
});

test("who is signed in is only asked once", async () => {
  answers = [session];
  expect(await getUser()).toEqual(asha);
  expect(await getUser()).toEqual(asha);
});

test("an answer that breaks off does not sign anybody out", async () => {
  const broken = () => new Response(new ReadableStream({ start: (stream) => stream.error(new Error("the page was left")) }));
  answers = [broken, session];
  await expect(getUser()).rejects.toMatchObject({ code: "offline" });
  expect(await getUser()).toEqual(asha);
});

test("an answer from before signing in is not remembered afterwards", async () => {
  let arrive!: (response: Response) => void;
  answers = [() => new Promise((resolve) => { arrive = resolve; }), () => Response.json({}), session];
  const early = getUser();
  await api("/auth/sign-in/email-otp", { body: {} });
  arrive(Response.json(null));
  expect(await early).toBeNull();
  expect(await getUser()).toEqual(asha);
});
