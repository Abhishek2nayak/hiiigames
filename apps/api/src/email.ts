import { GMAIL, sendMail } from "../../../deploy/cloudflare/gmail.ts";
import type { Config } from "./config.ts";

export type Email = {
  subject: string;
  /** Plain paragraphs. Escaped before they go into the HTML version, because some hold what people typed. */
  text: string[];
  button?: { label: string; url: string };
  /** Small print below the button. */
  note?: string;
};
export type SendEmail = (to: string, email: Email) => Promise<void>;

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const paragraph = (value: string, style: string) => `<p style="margin:0 0 16px;${style}">${escape(value).replaceAll("\n", "<br>")}</p>`;

/** Tables and inline styles, because that is what mail apps understand. */
export function render({ subject, text, button, note }: Email) {
  const plain = [...text, ...(button ? [`${button.label}:\n${button.url}`] : []), ...(note ? [note] : [])].join("\n\n");
  const dots = ["#ff5a2b", "#ffc21a", "#12b5e5"].map((c) => `<span style="display:inline-block;width:10px;height:22px;margin:0 1px;border-radius:5px;background:${c}"></span>`).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#c9f1fc;font-family:Arial,Helvetica,sans-serif;color:#10225a"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td style="padding:0 8px 16px;font-size:26px;font-weight:bold">h${dots}games</td></tr>
<tr><td style="background:#ffffff;border-radius:24px;padding:32px"><h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${escape(subject)}</h1>
${text.map((t) => paragraph(t, "font-size:16px;line-height:1.55")).join("\n")}
${button ? `<p style="margin:24px 0"><a href="${escape(button.url)}" style="display:inline-block;background:#ffc21a;color:#10225a;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:14px">${escape(button.label)}</a></p>` : ""}
${note ? paragraph(note, "font-size:14px;line-height:1.5;color:#52628f") : ""}</td></tr></table></td></tr></table></body></html>`;
  return { plain, html };
}

/** Resend once there is a domain, a Gmail account until then. On your own computer, emails end up in the log. */
export function createEmail(config: Config): SendEmail {
  if (config.resendApiKey) return resend(config);
  if (config.gmailUser && config.gmailPassword) {
    return async (to, email) => {
      const { connect } = await import("cloudflare:sockets");
      const { plain, html } = render(email);
      await sendMail(connect(GMAIL, { secureTransport: "on", allowHalfOpen: false }), { user: config.gmailUser, password: config.gmailPassword }, { to, replyTo: config.contactEmail || config.gmailUser, subject: email.subject, text: plain, html });
    };
  }
  return async (to, email) => {
    if (!config.local) throw new Error("No email service is set up. Add RESEND_API_KEY, or GMAIL_USER with GMAIL_APP_PASSWORD");
    const { plain, html } = render(email);
    if (config.mailboxUrl) await fetch(config.mailboxUrl, { method: "POST", body: JSON.stringify({ to, subject: email.subject, text: plain, html }) });
    else console.log(`Email to ${to}: ${email.subject}\n${plain}\n`);
  };
}

function resend(config: Config): SendEmail {
  if (!config.emailFrom) throw new Error("Missing setting EMAIL_FROM");
  return async (to, email) => {
    const { plain, html } = render(email);
    // The same key on every attempt, so a retry never sends the message twice.
    const headers = { Authorization: `Bearer ${config.resendApiKey}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() };
    const body = JSON.stringify({ from: config.emailFrom, to, subject: email.subject, text: plain, html, ...(config.contactEmail ? { reply_to: config.contactEmail } : {}) });
    for (let attempt = 1; ; attempt++) {
      const response = await fetch("https://api.resend.com/emails", { method: "POST", headers, body, signal: AbortSignal.timeout(10_000) }).catch(() => null);
      if (response?.ok) return;
      const again = !response || response.status === 429 || response.status >= 500;
      if (!again || attempt === 3) throw new Error(`Email provider answered ${response?.status ?? "nothing"}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  };
}
