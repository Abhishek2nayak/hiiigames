"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { api, safePath } from "./client.ts";
import { Field, Narrow, Problem } from "./form.tsx";
import { useAction } from "./hooks.tsx";

type Step = "in" | "up" | "code" | "sent" | "forgot" | "forgot-sent";
const values = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
};

export function AuthForm({ privacyUrl }: { privacyUrl: string }) {
  const params = useSearchParams();
  const next = safePath(params.get("next"));
  const [step, setStep] = useState<Step>(params.has("new") ? "up" : "in");
  const [email, setEmail] = useState("");
  const { busy, error, run } = useAction();
  // A full page load, so nothing from the signed-out state is kept.
  const done = () => location.assign(next);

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
      <form
        key={step}
        className="space-y-4"
        onSubmit={(event) => {
          const { email: to = "", password = "", name = "", year = "" } = values(event);
          setEmail(to);
          void run(async () => {
            if (signUp) {
              // Only the yes or no leaves the browser, never the year itself.
              const adult = new Date().getFullYear() - Number(year) > 18;
              await api("/auth/sign-up/email", { body: { email: to, password, name, adult, callbackURL: `${location.origin}/signin?next=${encodeURIComponent(next)}` } });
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
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary btn-large w-full" disabled={busy}>{signUp ? "Create account" : "Sign in"}</button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-3 text-soft">
        <button type="button" className="underline underline-offset-4 hover:text-text" onClick={() => setStep(signUp ? "in" : "up")}>
          {signUp ? "I already have an account" : "Create an account"}
        </button>
        {!signUp && <button type="button" className="underline underline-offset-4 hover:text-text" onClick={() => setStep("forgot")}>Forgot password</button>}
      </div>
      {signUp && <p className="mt-6 text-sm text-muted">You can play every game without an account. <Link className="underline" href={privacyUrl}>What we store</Link></p>}
    </Narrow>
  );
}

export function ResetPassword() {
  const token = useSearchParams().get("token");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  if (done || !token) {
    return (
      <Narrow title={done ? "Password changed" : "This link does not work"}>
        <p className="text-soft">{done ? "You can sign in with your new password." : "It may have expired. Ask for a new one from the sign-in page."}</p>
        <Link className="btn btn-primary mt-6" href="/signin">Go to sign in</Link>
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
