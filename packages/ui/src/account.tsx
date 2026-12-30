import { useState } from "react";
import { ApiError, api, type User } from "./client.ts";
import { Field, Problem } from "./form.tsx";
import { useAction, useApi } from "./hooks.tsx";

function Password({ user, set }: { user: User; set: boolean }) {
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <div className="max-w-sm space-y-4">
      <p className="text-soft">{set ? "We email you a link to set a new one. Afterwards you sign in again everywhere." : "With a password, you no longer need a code from an email to sign in."}</p>
      <Problem>{error?.message}</Problem>
      {sent ? <p role="status" className="font-semibold">The link is on its way to {user.email}.</p> : <button type="button" className="btn" disabled={busy} onClick={() => run(() => api("/auth/request-password-reset", { body: { email: user.email } }).then(() => setSent(true)))}>{set ? "Reset my password" : "Set a password"}</button>}
    </div>
  );
}

function TwoStep({ user, password }: { user: User; password: boolean }) {
  const [setup, setSetup] = useState<{ image: string; secret: string; backupCodes: string[] }>();
  const { busy, error, run } = useAction();

  if (user.twoFactorEnabled) {
    return <p className="text-soft">On. You enter a code from your authenticator app each time you sign in.</p>;
  }
  if (!setup) {
    return (
      <form className="max-w-sm space-y-4" onSubmit={(event) => {
        event.preventDefault();
        const typed = new FormData(event.currentTarget).get("password");
        void run(async () => {
          const { toDataURL } = await import("qrcode");
          const { totpURI, backupCodes } = await api<{ totpURI: string; backupCodes: string[] }>("/auth/two-factor/enable", { body: typed ? { password: typed } : {} });
          setSetup({ image: await toDataURL(totpURI, { margin: 2, width: 208 }), secret: new URL(totpURI).searchParams.get("secret") ?? "", backupCodes });
        });
      }}>
        <p className="text-soft">A code from an authenticator app protects your account even if someone gets into your email. Everybody who publishes or reviews games needs this.</p>
        {password && <Field label="Your password" name="password" type="password" autoComplete="current-password" required />}
        <Problem>{error?.code === "INVALID_PASSWORD" ? "That password is not right" : error?.message}</Problem>
        <button className="btn btn-primary" disabled={busy}>Set up</button>
      </form>
    );
  }
  return (
    <form className="space-y-5" onSubmit={(event) => {
      event.preventDefault();
      const code = String(new FormData(event.currentTarget).get("code"));
      void run(() => api("/auth/two-factor/verify-totp", { body: { code } }).then(() => location.reload()));
    }}>
      <div className="flex flex-wrap gap-6">
        <img src={setup.image} width={208} height={208} alt="QR code for your authenticator app" className="rounded-control" />
        <div className="max-w-xs">
          <p className="text-soft">Scan this with your authenticator app, or type this key into it:</p>
          <p className="mt-1 font-mono text-sm break-all">{setup.secret}</p>
          <p className="mt-4 text-soft">Keep these backup codes somewhere safe. Each works once if you lose your phone:</p>
          <p className="mt-1 columns-2 font-mono text-sm">{setup.backupCodes.map((code) => <span key={code} className="block">{code}</span>)}</p>
        </div>
      </div>
      <div className="max-w-sm space-y-4">
        <Field label="Code from the app" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" required />
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary" disabled={busy}>Turn on</button>
      </div>
    </form>
  );
}

export function AccountSettings({ user }: { user: User }) {
  const signOut = useAction();
  const remove = useAction();
  const { data: ways } = useApi<{ providerId: string }[]>("/auth/list-accounts");
  const password = Boolean(ways?.some((w) => w.providerId === "credential"));
  return (
    <div className="max-w-2xl space-y-6">
      <section className="panel flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl">{user.name}</h2>
          <p className="text-soft">{user.email}</p>
        </div>
        <button type="button" className="btn" disabled={signOut.busy} onClick={() => signOut.run(() => api("/auth/sign-out", { body: {} }).then(() => location.assign("/")))}>Sign out</button>
      </section>
      <section className="panel">
        <h2 className="mb-2 text-2xl">Two-step sign-in</h2>
        {ways && <TwoStep user={user} password={password} />}
      </section>
      {ways && (password || user.role !== "player") && (
        <section className="panel">
          <h2 className="mb-2 text-2xl">Password</h2>
          <Password user={user} set={password} />
        </section>
      )}
      <section className="panel">
        <h2 className="mb-2 text-2xl">Delete account</h2>
        <div className="max-w-sm space-y-4">
          <p className="text-soft">This removes your profile, saves, favourites and ratings right away. It cannot be undone.</p>
          <Problem>{remove.error?.message}</Problem>
          <button type="button" className="btn text-bad" disabled={remove.busy} onClick={() => {
            if (!confirm("Delete your account for good?")) return;
            void remove.run(() => api("/auth/delete-user", { body: {} }).then(() => location.assign("/"), (cause) => {
              // Someone else at an open computer cannot do this days later.
              throw cause instanceof ApiError && cause.code === "SESSION_EXPIRED" ? new ApiError(cause.status, cause.code, "To be sure it is you, sign out and in again first. Then delete it within a day") : cause;
            }));
          }}>Delete my account</button>
        </div>
      </section>
    </div>
  );
}
