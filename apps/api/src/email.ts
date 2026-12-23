import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Config } from "./config.ts";

export type SendEmail = (to: string, subject: string, body: string) => Promise<void>;

export function createEmail(config: Config): SendEmail {
  if (!config.resendApiKey) {
    // Development: messages land in a local folder instead of an inbox.
    const outbox = path.join(config.dataDir, "outbox");
    return async (to, subject, body) => {
      await mkdir(outbox, { recursive: true });
      await writeFile(path.join(outbox, `${Date.now()}-${to}.txt`), `${subject}\n\n${body}\n`);
      console.log(`Email to ${to}: ${subject}\n${body}\n`);
    };
  }
  return async (to, subject, body) => {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: config.emailFrom, to, subject, text: body }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Email provider answered ${response.status}`);
  };
}
