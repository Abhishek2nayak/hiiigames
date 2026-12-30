import { type FormEvent, useEffect, useLayoutEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError, api, safePath } from "./client.ts";
import { Field, Narrow, Problem } from "./form.tsx";
import { useAction } from "./hooks.tsx";
import { PersonCheck } from "./person-check.tsx";

/** "code" is the one from the email, "app" the one from the authenticator app. */
type Step = "in" | "up" | "age" | "code" | "app" | "forgot" | "sent" | "reset";
const values = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
};

/** Codes our API and Google send back in the address. */
const REFUSED: Record<string, string> = {
  ADULTS_ONLY: "There is no account for that Google address yet. Create one below, it takes a moment.",
  TWO_STEP_ACCOUNT: "This account uses two-step sign-in. Type your email below, then the code from your app.",
  account_not_linked: "This email has an account that was never confirmed. Sign in with your email below instead.",
  access_denied: "You stopped the Google sign-in. Try again whenever you like.",
};
/** Answers of the sign-in library, in words that say what to do. */
const EXPLAINED: Record<string, string> = {
  INVALID_OTP: "That code is not right. Use the one in our newest email",
  OTP_EXPIRED: "That code is too old. Ask for a new one below",
  TOO_MANY_ATTEMPTS: "Too many wrong codes. Ask for a new one below",
  INVALID_CODE: "That code is not right. Your app shows a new one every 30 seconds",
  INVALID_BACKUP_CODE: "That backup code is not right, or was used before",
  INVALID_EMAIL_OR_PASSWORD: "The email or the password is not right",
  INVALID_TOKEN: "This link was already used or is too old. Ask for a new one below",
  PASSWORD_TOO_SHORT: "Use at least 10 characters",
  VERIFICATION_FAILED: "We could not tell that you are a person. Try once more",
};
const explain = (cause: unknown): never => {
  const words = cause instanceof ApiError && EXPLAINED[cause.code];
  throw words ? new ApiError(cause.status, cause.code, words) : cause;
};
const TOO_YOUNG = "Accounts are for people aged 18 and over. You can play every game without one.";
const isAdult = (year = "") => new Date().getFullYear() - Number(year) > 18;
const YearOfBirth = (props: { autoFocus?: boolean; defaultValue?: string }) => <Field label="Year of birth" name="year" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} required hint="Accounts are for adults. We do not store the year" {...props} />;
const quiet = "underline underline-offset-4 hover:text-text";

const GoogleButton = ({ busy, onClick }: { busy: boolean; onClick: () => void }) => (
  <button type="button" className="btn btn-large w-full" disabled={busy} onClick={onClick}>
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
    Continue with Google
  </button>
);

export function AuthForm({ privacyUrl, google = false, turnstile = "", passwords = false, home = "/", invited = false }: { /** Where people go after signing in, when no other page asked for it. */ home?: string; /** Nobody can just join here. Whoever was invited gets a link that opens the other form. */ invited?: boolean; privacyUrl: string; /** Asks for a password first. The Studio does, because the team has them. */ passwords?: boolean; google?: boolean; /** Cloudflare's site key. Empty means there is no check before we send a code. */ turnstile?: string }) {
  const [params] = useSearchParams();
  const next = params.get("next") ? safePath(params.get("next")) : home;
  const [step, setStep] = useState<Step>("in");
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [person, setPerson] = useState("");
  const [tries, setTries] = useState(0);
  const [withPassword, setWithPassword] = useState(passwords);
  const [token, setToken] = useState("");
  // The link from the email that sets a new password.
  useEffect(() => {
    const found = /^#reset=([\w-]+)$/.exec(location.hash)?.[1];
    if (!found) return;
    history.replaceState(history.state, "", location.pathname + location.search);
    setToken(found);
    setStep("reset");
  }, []);
  const { busy, error, run } = useAction();
  const email = typed.email ?? "";
  // A full page load, so nothing from the signed-out state is kept.
  const done = () => location.assign(next);

  const [notice, setNotice] = useState<string | null>(null);
  // Only now, because the page can be a plain file that was made without knowing what stands behind the "?".
  const refused = params.get("error"), joining = params.has("new") || refused === "ADULTS_ONLY";
  useLayoutEffect(() => {
    if (refused) setNotice(REFUSED[refused] ?? "Google sign-in did not work. Try again, or use your email.");
    if (joining) setStep("up");
  }, [refused, joining]);
  /** Sends one of our forms, with the proof that a person did it. Every proof works once. */
  const sendForm = async <T,>(path: string, body: Record<string, unknown>) => {
    if (turnstile && !person) throw new ApiError(0, "unchecked", "Wait until the check above says you are a person, then try again");
    try {
      return await api<T>(path, { body, headers: turnstile ? { "x-captcha-response": person } : {} });
    } catch (cause) {
      setTries((n) => n + 1);
      throw cause;
    }
  };
  const personCheck = turnstile && <PersonCheck key={`${step} ${tries}`} siteKey={turnstile} action="account" onAnswer={setPerson} />;
  const withGoogle = (adult: boolean) => run(async () => {
    const back = `${location.origin}/signin?next=${encodeURIComponent(next)}`;
    const { url } = await api<{ url: string }>("/auth/sign-in/social", { body: { provider: "google", callbackURL: location.origin + next, errorCallbackURL: back, ...(adult ? { additionalData: { adult } } : {}) } });
    location.assign(url);
  });

  if (step === "age") {
    return (
      <Narrow title="One question first">
        <form className="space-y-4" onSubmit={(event) => {
          const { year } = values(event);
          if (isAdult(year)) void withGoogle(true);
          else setNotice(TOO_YOUNG);
        }}>
          <YearOfBirth autoFocus />
          <Problem>{error?.message ?? notice}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Continue to Google</button>
        </form>
        <button type="button" className={`mt-6 text-soft ${quiet}`} onClick={() => { setNotice(null); setStep("up"); }}>Back</button>
      </Narrow>
    );
  }

  if (step === "forgot" || step === "sent") {
    return (
      <Narrow title={step === "sent" ? "Check your email" : "Set a new password"}>
        {step === "sent" ? <p className="text-soft">If <span className="font-semibold break-all text-text">{email}</span> has a password here, a link to set a new one is on its way. It works for one hour. Look in your spam folder too.</p> : (
          <form key={step} className="space-y-4" onSubmit={(event) => {
            const form = values(event);
            setTyped(form);
            void run(() => sendForm("/auth/request-password-reset", { email: form.email }).then(() => setStep("sent"), explain));
          }}>
            <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={email} required hint="We send you a link" />
            {personCheck}
            <Problem>{error?.message}</Problem>
            <button className="btn btn-primary btn-large w-full" disabled={busy}>Email me a link</button>
          </form>
        )}
        <button type="button" className={`mt-6 text-soft ${quiet}`} onClick={() => setStep("in")}>Back to sign in</button>
      </Narrow>
    );
  }

  if (step === "reset") {
    return (
      <Narrow title="Your new password">
        <form key={step} className="space-y-4" onSubmit={(event) => {
          const { password } = values(event);
          void run(() => api("/auth/reset-password", { body: { token, newPassword: password } }).then(() => {
            setNotice("Your new password is saved. Sign in with it.");
            setWithPassword(true);
            setStep("in");
          }, explain));
        }}>
          <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} autoFocus required hint="At least 10 characters. Use one that you have nowhere else" />
          <Problem>{error?.message}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Save the password</button>
        </form>
        <button type="button" className={`mt-6 text-soft ${quiet}`} onClick={() => setStep("forgot")}>Ask for a new link</button>
      </Narrow>
    );
  }

  if (step === "app") {
    return (
      <Narrow title="Now the code from your app">
        <form key={step} className="space-y-4" onSubmit={(event) => {
          const code = values(event).code!.replace(/\s/g, "");
          const path = /^\d{6}$/.test(code) ? "verify-totp" : "verify-backup-code";
          void run(() => api(`/auth/two-factor/${path}`, { body: { code } }).then(done, explain));
        }}>
          <Field label="Code" name="code" autoComplete="one-time-code" autoFocus required hint="From your authenticator app, or one of your backup codes" />
          <Problem>{error?.message}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Sign in</button>
        </form>
      </Narrow>
    );
  }

  const signUp = typed.year !== undefined;
  if (step === "code") {
    return (
      <Narrow title="Check your email">
        <p className="mb-5 text-soft">We sent a code with 6 digits to <span className="font-semibold break-all text-text">{email}</span>. It works for 10 minutes.</p>
        <form key={step} className="space-y-4" onSubmit={(event) => {
          const otp = values(event).code!.replace(/\s/g, "");
          void run(async () => {
            try {
              // Only the yes or no about the age leaves the browser, never the year itself.
              const result = await api<{ twoFactorRedirect?: boolean }>("/auth/sign-in/email-otp", { body: { email, otp, ...(signUp ? { name: typed.name, adult: true } : {}) } });
              if (result.twoFactorRedirect) setStep("app");
              else done();
            } catch (cause) {
              if (!(cause instanceof ApiError) || cause.code !== "ADULTS_ONLY") return explain(cause);
              setNotice(`There is no account for ${email} yet. Create one here, it takes a moment.`);
              setStep("up");
            }
          });
        }}>
          <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\s*(\d\s*){6}" title="The 6 digits from our email" autoFocus required hint="Nothing there? Look in your spam folder too" />
          <Problem>{error?.message}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>{signUp ? "Create account" : "Sign in"}</button>
        </form>
        {/@(gmail|googlemail)\.com$/i.test(email) && <a href="https://mail.google.com" target="_blank" rel="noreferrer" className="btn mt-3 w-full">Open Gmail</a>}
        <button type="button" className={`mt-6 text-soft ${quiet}`} onClick={() => { setNotice(null); setStep(signUp ? "up" : "in"); }}>Send a new code, or change the email</button>
      </Narrow>
    );
  }

  const creating = step === "up";
  const password = !creating && withPassword;
  return (
    <Narrow title={creating ? "Create your account" : "Sign in"}>
      {!invited && <div role="tablist" aria-label="Sign in or join" className="mb-6 grid grid-cols-2 gap-1 rounded-[15px] bg-black/35 p-1">
        {([["in", "Sign in"], ["up", "Create account"]] as const).map(([to, label]) => <button key={to} type="button" role="tab" aria-selected={step === to} onClick={() => { setNotice(null); setStep(to); }} className={`h-11 rounded-xl font-bold transition-colors ${step === to ? "bg-white text-ink" : "text-soft hover:text-white"}`}>{label}</button>)}
      </div>}
      {notice && <p role="alert" className="mb-5 rounded-control bg-[#ffe48a] px-4 py-3 font-medium text-ink">{notice}</p>}
      {google && (
        <>
          <GoogleButton busy={busy} onClick={() => { setNotice(null); if (creating) setStep("age"); else void withGoogle(false); }} />
          <p className="my-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with your email</p>
        </>
      )}
      {/* One key for every way in, so the email box stays the same one: what somebody is typing is never lost. */}
      <form key="start" className="space-y-4" onSubmit={(event) => {
        const form = values(event);
        const { password: _, ...kept } = form;
        setTyped(kept);
        setNotice(null);
        if (creating && !isAdult(form.year)) return setNotice(TOO_YOUNG);
        void run(async () => {
          try {
            if (password) {
              const result = await sendForm<{ twoFactorRedirect?: boolean }>("/auth/sign-in/email", { email: form.email, password: form.password });
              if (result.twoFactorRedirect) setStep("app");
              else done();
            } else {
              await sendForm("/auth/email-otp/send-verification-otp", { email: form.email, type: "sign-in" });
              setStep("code");
            }
          } catch (cause) {
            if (!(cause instanceof ApiError) || cause.code !== "USE_PASSWORD") return explain(cause);
            setNotice("This account signs in with a password.");
            setWithPassword(true);
            setStep("in");
          }
        });
      }}>
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={email} required {...(creating || password ? {} : { hint: "We send you a code. There is no password to remember" })} />
        {password && <Field label="Password" name="password" type="password" autoComplete="current-password" required />}
        {creating && <Field label="Name" name="name" autoComplete="nickname" maxLength={40} defaultValue={typed.name} required />}
        {creating && <YearOfBirth {...(typed.year ? { defaultValue: typed.year } : {})} />}
        {personCheck}
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary btn-large w-full" disabled={busy}>{password ? "Sign in" : "Email me a code"}</button>
      </form>
      {password && <div className="mt-6 flex flex-col items-start gap-3 text-soft"><button type="button" className={quiet} onClick={() => { setNotice(null); setStep("forgot"); }}>Forgot your password?</button><button type="button" className={quiet} onClick={() => { setNotice(null); setWithPassword(false); }}>No password? Get a code by email</button></div>}
      {creating && !invited && <p className="mt-6 text-sm text-muted">You can play every game without an account. <Link className="underline" to={privacyUrl}>What we store</Link></p>}
    </Narrow>
  );
}
