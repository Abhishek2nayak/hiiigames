import { type FormEvent, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError, api, safePath } from "./client.ts";
import { Field, Narrow, Problem } from "./form.tsx";
import { useAction } from "./hooks.tsx";
import { PersonCheck } from "./person-check.tsx";

type Step = "in" | "up" | "age" | "code" | "sent" | "forgot" | "forgot-sent";
const values = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
};

/** Codes our API and Google send back in the address. */
const REFUSED: Record<string, string> = {
  ADULTS_ONLY: "There is no account for that Google address yet. Create one below, it takes a moment.",
  TWO_STEP_ACCOUNT: "This account uses two-step sign-in. Sign in with your password, then your code.",
  account_not_linked: "This email has an account that was never confirmed. Open the link in our email first, or reset the password.",
  access_denied: "You stopped the Google sign-in. Try again whenever you like.",
};
const isAdult = (year = "") => new Date().getFullYear() - Number(year) > 18;

const GoogleButton = ({ busy, onClick }: { busy: boolean; onClick: () => void }) => (
  <button type="button" className="btn btn-large w-full" disabled={busy} onClick={onClick}>
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
    Continue with Google
  </button>
);

export function AuthForm({ privacyUrl, google = false, turnstile = "" }: { privacyUrl: string; google?: boolean; /** Cloudflare's site key. Empty means sign-up has no check. */ turnstile?: string }) {
  const [params] = useSearchParams();
  const next = safePath(params.get("next"));
  const [step, setStep] = useState<Step>(params.has("new") || params.get("error") === "ADULTS_ONLY" ? "up" : "in");
  const [email, setEmail] = useState("");
  const [person, setPerson] = useState("");
  const [tries, setTries] = useState(0);
  const { busy, error, run } = useAction();
  // A full page load, so nothing from the signed-out state is kept.
  const done = () => location.assign(next);

  const refused = params.get("error");
  const [notice, setNotice] = useState(refused && (REFUSED[refused] ?? "Google sign-in did not work. Try again, or use your email."));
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
          else setNotice("Accounts are for people aged 18 and over. You can play every game without one.");
        }}>
          <Field label="Year of birth" name="year" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} autoFocus required hint="Accounts are for adults. We do not store the year" />
          <Problem>{error?.message ?? notice}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Continue to Google</button>
        </form>
        <button type="button" className="mt-6 text-soft underline underline-offset-4 hover:text-text" onClick={() => { setNotice(null); setStep("up"); }}>Back</button>
      </Narrow>
    );
  }

  if (step === "sent" || step === "forgot-sent") {
    return (
      <Narrow title="Check your email">
        <p className="text-soft">
          {step === "sent" ? `We sent a link to ${email}. Open it to confirm your email, then sign in.` : `If ${email} has an account, a link to choose a new password is on its way.`}
        </p>
        <button type="button" className="btn mt-6" onClick={() => setStep("in")}>Back to sign in</button>
      </Narrow>
    );
  }

  if (step === "code") {
    return (
      <Narrow title="Enter your code">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            const code = values(event).code!.replace(/\s/g, "");
            const path = /^\d{6}$/.test(code) ? "verify-totp" : "verify-backup-code";
            void run(() => api(`/auth/two-factor/${path}`, { body: { code } }).then(done));
          }}
        >
          <Field label="Code" name="code" autoComplete="one-time-code" autoFocus required hint="From your authenticator app, or one of your backup codes" />
          <Problem>{error?.message}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Sign in</button>
        </form>
      </Narrow>
    );
  }

  if (step === "forgot") {
    return (
      <Narrow title="Reset your password">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            const { email: to = "" } = values(event);
            setEmail(to);
            void run(async () => {
              await api("/auth/request-password-reset", { body: { email: to, redirectTo: `${location.origin}/reset-password` } });
              setStep("forgot-sent");
            });
          }}
        >
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Problem>{error?.message}</Problem>
          <button className="btn btn-primary btn-large w-full" disabled={busy}>Send link</button>
        </form>
      </Narrow>
    );
  }

  const signUp = step === "up";
  return (
    <Narrow title={signUp ? "Create your account" : "Sign in"}>
      {notice && <p role="alert" className="mb-5 rounded-control bg-[#ffe48a] px-4 py-3 font-medium">{notice}</p>}
      {google && (
        <>
          <GoogleButton busy={busy} onClick={() => { setNotice(null); if (signUp) setStep("age"); else void withGoogle(false); }} />
          <p className="my-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with your email</p>
        </>
      )}
      <form
        key={step}
        className="space-y-4"
        onSubmit={(event) => {
          const { email: to = "", password = "", name = "", year = "" } = values(event);
          setEmail(to);
          void run(async () => {
            if (signUp) {
              // Only the yes or no leaves the browser, never the year itself.
              const adult = isAdult(year);
              if (turnstile && !person) throw new ApiError(0, "unchecked", "Wait until the check above says you are a person, then try again");
              try {
                await api("/auth/sign-up/email", { body: { email: to, password, name, adult, callbackURL: `${location.origin}/signin?next=${encodeURIComponent(next)}` }, headers: turnstile ? { "x-captcha-response": person } : {} });
              } catch (cause) {
                setTries((n) => n + 1);
                if (cause instanceof ApiError && cause.code === "VERIFICATION_FAILED") throw new ApiError(cause.status, cause.code, "We could not tell that you are a person. Try once more");
                throw cause;
              }
              return setStep("sent");
            }
            const result = await api<{ twoFactorRedirect?: boolean }>("/auth/sign-in/email", { body: { email: to, password } });
            if (result.twoFactorRedirect) setStep("code");
            else done();
          });
        }}
      >
        {signUp && <Field label="Name" name="name" autoComplete="nickname" maxLength={40} required />}
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={email} required />
        <Field label="Password" name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} minLength={signUp ? 10 : undefined} required {...(signUp ? { hint: "At least 10 characters" } : {})} />
        {signUp && <Field label="Year of birth" name="year" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} required hint="Accounts are for adults. We do not store the year" />}
        {signUp && turnstile && <PersonCheck key={tries} siteKey={turnstile} action="signup" onAnswer={setPerson} />}
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary btn-large w-full" disabled={busy}>{signUp ? "Create account" : "Sign in"}</button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-3 text-soft">
        <button type="button" className="underline underline-offset-4 hover:text-text" onClick={() => setStep(signUp ? "in" : "up")}>
          {signUp ? "I already have an account" : "Create an account"}
        </button>
        {!signUp && <button type="button" className="underline underline-offset-4 hover:text-text" onClick={() => setStep("forgot")}>Forgot password</button>}
      </div>
      {signUp && <p className="mt-6 text-sm text-muted">You can play every game without an account. <Link className="underline" to={privacyUrl}>What we store</Link></p>}
    </Narrow>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  if (done || !token) {
    return (
      <Narrow title={done ? "Password changed" : "This link does not work"}>
        <p className="text-soft">{done ? "You can sign in with your new password." : "It may have expired. Ask for a new one from the sign-in page."}</p>
        <Link className="btn btn-primary mt-6" to="/signin">Go to sign in</Link>
      </Narrow>
    );
  }
  return (
    <Narrow title="Choose a new password">
      <form className="space-y-4" onSubmit={(event) => {
        const { password } = values(event);
        void run(() => api("/auth/reset-password", { body: { newPassword: password, token } }).then(() => setDone(true)));
      }}>
        <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters" />
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary btn-large w-full" disabled={busy}>Save password</button>
      </form>
    </Narrow>
  );
}
