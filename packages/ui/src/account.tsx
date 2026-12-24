import { type FormEvent, useEffect, useState } from "react";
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
          const { toDataURL } = await import("qrcode");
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

/** For people who came with Google. The second step and later sign-ins with it need a password. */
function SetPassword({ user }: { user: User }) {
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  if (sent) return <p className="text-soft">We sent a link to {user.email}. Choose a password there, then come back to this page.</p>;
  return (
    <div className="space-y-4">
      <p className="text-soft">You sign in with Google. Two-step sign-in also needs a password, and developers need two-step sign-in before a game can be reviewed.</p>
      <Problem>{error?.message}</Problem>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(() => api("/auth/request-password-reset", { body: { email: user.email, redirectTo: `${location.origin}/reset-password` } }).then(() => setSent(true)))}>Email me a link to set one</button>
    </div>
  );
}

export function AccountSettings({ user }: { user: User }) {
  const [hasPassword, setHasPassword] = useState(true);
  useEffect(() => {
    api<{ providerId: string }[]>("/auth/list-accounts").then((list) => setHasPassword(list.some((a) => a.providerId === "credential")), () => {});
  }, []);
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
        {hasPassword ? <TwoStep user={user} /> : <SetPassword user={user} />}
      </section>
      <section className="panel">
        <h2 className="mb-2 text-2xl">Delete account</h2>
        <form className="max-w-sm space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (!hasPassword && !confirm("Delete your account for good?")) return;
          const body = hasPassword ? { password: value(event, "password") } : {};
          void remove.run(() => api("/auth/delete-user", { body }).then(() => location.assign("/")));
        }}>
          <p className="text-soft">This removes your profile, saves, favourites and ratings right away. It cannot be undone.</p>
          {hasPassword && <Field label="Your password" name="password" type="password" autoComplete="current-password" required />}
          <Problem>{remove.error?.message}</Problem>
          <button className="btn text-bad" disabled={remove.busy}>Delete my account</button>
        </form>
      </section>
    </div>
  );
}
