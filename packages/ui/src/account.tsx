"use client";

import { toDataURL } from "qrcode";
import { type FormEvent, useState } from "react";
import { api, type User } from "./client.ts";
import { Field, Problem } from "./form.tsx";
import { useAction } from "./hooks.tsx";

const value = (event: FormEvent<HTMLFormElement>, name: string) => {
  event.preventDefault();
  return String(new FormData(event.currentTarget).get(name));
};

function TwoStep({ user }: { user: User }) {
  const [setup, setSetup] = useState<{ image: string; secret: string; backupCodes: string[] }>();
  const { busy, error, run } = useAction();

  if (user.twoFactorEnabled) {
    return <p className="text-soft">On. You enter a code from your authenticator app each time you sign in.</p>;
  }
  if (!setup) {
    return (
      <form className="max-w-sm space-y-4" onSubmit={(event) => {
        const password = value(event, "password");
        void run(async () => {
          const { totpURI, backupCodes } = await api<{ totpURI: string; backupCodes: string[] }>("/auth/two-factor/enable", { body: { password } });
          setSetup({ image: await toDataURL(totpURI, { margin: 2, width: 208 }), secret: new URL(totpURI).searchParams.get("secret") ?? "", backupCodes });
        });
      }}>
        <p className="text-soft">A code from an authenticator app protects your account even if someone learns your password. Developers need this before a game can be reviewed.</p>
        <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
        <Problem>{error?.message}</Problem>
        <button className="btn btn-primary" disabled={busy}>Set up</button>
      </form>
    );
  }
  return (
    <form className="space-y-5" onSubmit={(event) => {
      const code = value(event, "code");
      void run(() => api("/auth/two-factor/verify-totp", { body: { code } }).then(() => location.reload()));
    }}>
      <div className="flex flex-wrap gap-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser, nothing to optimise */}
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
        <TwoStep user={user} />
      </section>
      <section className="panel">
        <h2 className="mb-2 text-2xl">Delete account</h2>
        <form className="max-w-sm space-y-4" onSubmit={(event) => {
          const password = value(event, "password");
          void remove.run(() => api("/auth/delete-user", { body: { password } }).then(() => location.assign("/")));
        }}>
          <p className="text-soft">This removes your profile, saves, favourites and ratings right away. It cannot be undone.</p>
          <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
          <Problem>{remove.error?.message}</Problem>
          <button className="btn text-bad" disabled={remove.busy}>Delete my account</button>
        </form>
      </section>
    </div>
  );
}
