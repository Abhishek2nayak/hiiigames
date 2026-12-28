import { api, type Role } from "@hiii/ui/client";
import { Field, Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import { useMe } from "@/components/shell";
import { TeamProblem } from "@/components/team-problem";
import type { Member } from "@/lib/types";

const ROLES: [Exclude<Role, "player">, string, string][] = [
  ["viewer", "Viewer", "Sees visitors and all games. Cannot change anything."],
  ["reviewer", "Reviewer", "Also reviews games, handles reports and claims, features games and switches them off."],
  ["admin", "Admin", "Also adds people here and gives them their role."],
];

export default function TeamPage() {
  const { data, error, reload } = useApi<{ people: Member[] }>("/v1/admin/team");
  const { busy, error: failed, run } = useAction();
  const me = useMe();
  if (error) return <TeamProblem error={error} />;
  if (!data) return null;
  const save = (email: string, role: string) => run(async () => { await api("/v1/admin/team", { body: { email, role } }); await reload(); });
  return (
    <>
      <title>Team | hiiigames Studio</title>
      <h1 className="poster studio-title">Team</h1>
      <div className="mt-4 empty:hidden"><Problem>{failed?.message}</Problem></div>
      <ul className="panel mt-8 divide-y divide-line">
        {data.people.map((p) => {
          const fixed = p.owner || p.email === me.email;
          return (
            <li key={p.email} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate font-semibold">{p.name ?? p.email}</p>
                {p.name && <p className="truncate text-soft">{p.email}</p>}
                <p className="text-sm text-muted">{!p.joined ? "Has no account yet. The role is ready for when they sign up" : p.role === "player" ? "Has an account, but no role" : p.twoStep ? "Ready" : "Still has to turn on two-step sign-in"}</p>
              </div>
              {fixed ? <span className="text-soft">{p.owner ? "Owner, always an admin" : "Admin, you"}</span> : (
                <>
                  <select aria-label={`Role of ${p.name ?? p.email}`} className="field h-10 w-40 py-0" value={p.role} disabled={busy} onChange={(event) => void save(p.email, event.target.value)}>
                    {p.role === "player" && <option value="player">No role</option>}
                    {ROLES.map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                  </select>
                  {p.role !== "player" && <button type="button" className="btn btn-small text-bad" disabled={busy} onClick={() => confirm(`Take ${p.name ?? p.email} off the team?`) && void save(p.email, "player")}>Remove</button>}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <section className="mt-10">
        <h2 className="mb-4 text-2xl">Add somebody</h2>
        <form className="panel grid items-end gap-4 sm:grid-cols-[1fr_11rem_auto]" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const { email, role } = Object.fromEntries(new FormData(form)) as Record<string, string>;
          void save(email!, role!).then((done) => { if (done) form.reset(); });
        }}>
          <Field label="Email" name="email" type="email" required maxLength={200} autoComplete="off" />
          <label className="block"><span className="font-semibold">Role</span><select name="role" defaultValue="reviewer" className="field mt-1.5 h-12">{ROLES.map(([role, label]) => <option key={role} value={role}>{label}</option>)}</select></label>
          <button className="btn btn-primary h-12" disabled={busy}>Add</button>
        </form>
        <p className="mt-2 text-sm text-muted">They get an email with a link to these pages.</p>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-2xl">What each role can do</h2>
        <dl className="panel divide-y divide-line">{ROLES.map(([role, label, text]) => <div key={role} className="py-3 sm:grid sm:grid-cols-[8rem_1fr]"><dt className="font-semibold">{label}</dt><dd className="text-soft">{text}</dd></div>)}</dl>
      </section>
    </>
  );
}
