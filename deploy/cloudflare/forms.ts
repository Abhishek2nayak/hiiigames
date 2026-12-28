import type { Mail } from "./gmail.ts";

/** The forms of the standalone site, under /api/v1/. Nothing is stored: each one becomes an email to the team. */
export type Form = "contact" | "takedowns";
export const isForm = (name: string): name is Form => name === "contact" || name === "takedowns";

export type Tools = {
  findGame: (slug: string) => Promise<{ slug: string; title: string } | null>;
  send: (mail: Omit<Mail, "to">) => Promise<void>;
};

class Refusal extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** What browsers accept in an email field, plus a dot in the domain. Leaves no room for a second address or header. */
const EMAIL = /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

/** Asks Cloudflare about the answer of the check in the form. Any doubt is a no. */
async function isPerson(request: Request, action: Form) {
  const token = request.headers.get("x-captcha-response") ?? "";
  if (!token || token.length > 2048) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET!, response: token, remoteip: request.headers.get("CF-Connecting-IP") ?? "" }),
    });
    const result = await response.json() as { success?: boolean; action?: string; hostname?: string; "error-codes"?: string[] };
    const ok = result.success === true && result.action === action && result.hostname === new URL(process.env.SITE_ORIGIN!).hostname;
    if (!ok) console.warn("Bot check refused", result["error-codes"], result.action, result.hostname);
    return ok;
  } catch (error) {
    console.error("Bot check failed", error);
    return false;
  }
}

async function write(form: Form, input: Record<string, unknown>, findGame: Tools["findGame"]): Promise<Omit<Mail, "to">> {
  const field = (name: string, label: string, min: number, max: number) => {
    const value = typeof input[name] === "string" ? input[name].trim() : "";
    if (value.length < min || value.length > max) throw new Refusal(400, "invalid", `${label}: between ${min} and ${max} characters, please`);
    return value;
  };
  const name = field("name", "Name", 2, 100);
  const email = field("email", "Email", 5, 200);
  if (!EMAIL.test(email)) throw new Refusal(400, "invalid", "That email address does not look right");
  const from = `-- \n${name}\n${email}\n\nSent with the form on ${process.env.SITE_ORIGIN}. Your answer goes to the address above, which nobody has confirmed.`;
  if (form === "contact") return { replyTo: email, subject: `Message from ${name}`, text: `${field("message", "Message", 10, 3000)}\n\n${from}` };

  const work = field("work", "What was copied", 20, 3000);
  if (!input.truthful) throw new Refusal(400, "unticked", "Tick the box to confirm your claim");
  // The address of the game's page, or just the last part of it.
  const slug = field("game", "Address of the game", 1, 300).toLowerCase().match(/(?:^|\/game\/)([a-z0-9-]+)\/?(?:[?#].*)?$/)?.[1];
  const game = slug ? await findGame(slug) : null;
  if (!game) throw new Refusal(404, "no_game", "We could not find that game. Copy the address from the game's page");
  return {
    replyTo: email,
    subject: `Copyright claim: ${game.title}, by ${name}`,
    text: `${name} says this game uses their work without permission:\n${process.env.SITE_ORIGIN}/game/${game.slug}\n\n${work}\n\nThey confirmed that the work is theirs, or that they may speak for its owner, and that nobody gave permission.\n\n${from}`,
  };
}

export async function receiveForm(form: Form, request: Request, { findGame, send }: Tools): Promise<Response> {
  try {
    const { GMAIL_USER, GMAIL_APP_PASSWORD, TURNSTILE_SECRET } = process.env;
    if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !TURNSTILE_SECRET) throw new Refusal(503, "unavailable", "This form is not available right now");
    if (!(await isPerson(request, form))) throw new Refusal(403, "VERIFICATION_FAILED", "We could not tell that you are a person. Try once more");
    const input = await request.json().catch(() => null);
    const mail = await write(form, input && typeof input === "object" ? input as Record<string, unknown> : {}, findGame);
    await send(mail).catch((error) => {
      console.error("Mail not sent", error);
      throw new Refusal(502, "not_sent", "We could not send this just now. Try again in a few minutes");
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
}
