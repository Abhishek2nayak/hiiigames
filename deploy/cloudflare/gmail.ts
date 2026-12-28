/** Sends one email through a Gmail account, over SMTP. Gmail allows about 500 a day. */
export const GMAIL = { hostname: "smtp.gmail.com", port: 465 };

/** The part of a Cloudflare socket that we use. It has to be encrypted already. */
export type Connection = { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array>; close(): Promise<void> };
export type Account = { user: string; password: string };
export type Mail = { to: string; replyTo: string; subject: string; text: string; /** The same message with a design. Mail apps that cannot show it use `text`. */ html?: string };

const base64 = (value: string) => Buffer.from(value).toString("base64");
/** Headers are ASCII. Encoding everything also means that typed text can never start a header of its own. */
const encoded = (value: string) => (value.match(/.{1,11}/gsu) ?? []).map((part) => `=?UTF-8?B?${base64(part)}?=`).join("\r\n ");

const part = (type: string, content: string) => [
  `Content-Type: ${type}; charset=utf-8`,
  "Content-Transfer-Encoding: base64",
  "",
  // No line of base64 starts with a dot, which would end the message early.
  ...(base64(content).match(/.{1,76}/g) ?? []),
];

export function compose({ to, replyTo, subject, text, html }: Mail, user: string, now = new Date()) {
  const border = `hiii-${crypto.randomUUID()}`;
  return [
    `From: hiiigames <${user}>`,
    `To: <${to}>`,
    `Reply-To: <${replyTo}>`,
    `Subject: ${encoded(subject)}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    "MIME-Version: 1.0",
    ...(html === undefined
      ? part("text/plain", text)
      : [`Content-Type: multipart/alternative; boundary="${border}"`, "", `--${border}`, ...part("text/plain", text), `--${border}`, ...part("text/html", html), `--${border}--`]),
  ].join("\r\n");
}

export async function sendMail(connection: Connection, { user, password }: Account, mail: Mail, patience = 15_000) {
  const reader = connection.readable.getReader();
  const writer = connection.writable.getWriter();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let received = "";

  /** Waits for one answer. "250-" goes on in the next line, "250 " is the last one. */
  async function expect(code: number) {
    for (;;) {
      const answer = /^(?:\d{3}-.*\r\n)*(\d{3})(?: .*)?\r\n/.exec(received);
      if (answer) {
        received = received.slice(answer[0].length);
        if (Number(answer[1]) !== code) throw new Error(`Gmail answered ${answer[0].trim()}`);
        return;
      }
      const { value, done } = await reader.read();
      if (done) throw new Error("Gmail hung up");
      received += decoder.decode(value, { stream: true });
    }
  }
  async function say(line: string, code: number) {
    await writer.write(encoder.encode(`${line}\r\n`));
    await expect(code);
  }
  async function talk() {
    await expect(220);
    await say("EHLO hiiigames", 250);
    await say(`AUTH PLAIN ${base64(`\0${user}\0${password}`)}`, 235);
    await say(`MAIL FROM:<${user}>`, 250);
    await say(`RCPT TO:<${mail.to}>`, 250);
    await say("DATA", 354);
    await say(`${compose(mail, user)}\r\n.`, 250);
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Gmail took too long")), patience); });
  const talking = talk();
  // When time runs out, closing the connection makes this fail as well, with nobody left to listen.
  talking.catch(() => {});
  try {
    await Promise.race([talking, tooLong]);
    // Gmail has the message now, so a problem with the goodbye does not matter.
    await writer.write(encoder.encode("QUIT\r\n")).catch(() => {});
  } finally {
    clearTimeout(timer);
    await connection.close().catch(() => {});
  }
}
