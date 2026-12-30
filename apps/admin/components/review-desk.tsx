import { api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction, useApi } from "@hiii/ui/hooks";
import type { ReactNode } from "react";
import { size, time } from "@hiii/ui/format";
import type { Details, Finding, GameStatus } from "@hiii/ui/games";
import { PageChanges } from "./page-changes";
import { Findings } from "@hiii/ui/findings";
import { Preview } from "@hiii/ui/preview";
import { TeamProblem } from "./team-problem";
import { Thumb } from "@hiii/ui/thumb";

type Data = {
  queue: { id: string; number: number; notes: string; submittedAt: string; findings: Finding[]; bytes: number | null; fileCount: number | null; details: Details; slug: string; studio: string; isUpdate: boolean; previewOrigin: string }[];
  pages: { id: string; slug: string; submittedAt: string; details: Details; published: Details; studio: string }[];
  reports: { id: string; reason: string; details: string; createdAt: string; gameId: string; slug: string }[];
  claims: { id: string; name: string; email: string; work: string; createdAt: string; slug: string; status: GameStatus; studio: string; earlier: number }[];
  uploads: { id: string; slug: string; stage: string; attempts: number; worker: string | null; lastError: string | null; createdAt: string }[];
  log: { id: string; action: string; about: string; createdAt: string; actor: string | null }[];
};
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-10"><h2 className="mb-4 text-2xl">{title}</h2>{children}</section>;

export function ReviewDesk() {
  const { data, error, reload } = useApi<Data>("/v1/admin/overview");
  const { busy, error: failed, run } = useAction();
  if (error) return <TeamProblem error={error} />;
  if (!data) return null;
  const post = (path: string, body: unknown = {}) => run(async () => { await api(`/v1/admin/${path}`, { body }); await reload(); });

  return (
    <>
      <title>Review | hiiigames Team</title>
      <h1 className="poster studio-title">Review</h1>
      <div className="mt-4 empty:hidden"><Problem>{failed?.message}</Problem></div>
      <Section title={`Waiting for review: ${data.queue.length}`}>
        {!data.queue.length && <p className="text-soft">Nothing is waiting.</p>}
        <ul className="space-y-4">
          {data.queue.map((v) => (
            <li key={v.id} className="panel grid gap-6 lg:grid-cols-[1fr_320px]">
              <div className="min-w-0">
                <div className="flex gap-4">
                  <Thumb cover={v.details.cover} title={v.details.title} className="w-28" />
                  <div className="min-w-0"><h3 className="text-2xl">{v.details.title}</h3><p className="text-soft">{v.studio}, version {v.number}, {v.isUpdate ? "update" : "new game"}</p><p className="text-sm text-muted tabular-nums">{time(v.submittedAt)}, {size(v.bytes ?? 0)} in {v.fileCount} {v.fileCount === 1 ? "file" : "files"}</p></div>
                </div>
                <p className="mt-4 font-semibold">{v.details.tagline}</p>
                <p className="mt-1 whitespace-pre-line text-soft">{v.details.description}</p>
                <p className="mt-3 text-sm text-muted">{v.details.category}{v.details.mobile ? ", says it works on phones" : ", computer only"}</p>
                {v.notes && <p className="mt-3 text-soft">What changed: {v.notes}</p>}
                <Findings list={v.findings} />
                <div className="mt-4"><Preview title={v.details.title} origin={v.previewOrigin} /></div>
              </div>
              <form onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
                void post(`versions/${v.id}/decision`, Object.fromEntries(form));
              }}>
                <label className="block"><span className="font-semibold">Note to the developer</span><textarea name="note" rows={5} maxLength={2000} className="field mt-1.5" /></label>
                <p className="mt-1 text-sm text-muted">Needed unless you approve</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button name="decision" value="approved" className="btn btn-primary" disabled={busy}>Approve</button>
                  <button name="decision" value="changes_requested" className="btn" disabled={busy}>Ask for changes</button>
                  <button name="decision" value="rejected" className="btn text-bad" disabled={busy}>Reject</button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      </Section>
      {data.pages.length > 0 && (
        <Section title={`Changed store pages: ${data.pages.length}`}>
          <ul className="space-y-4">
            {data.pages.map((p) => (
              <li key={`${p.id} ${p.submittedAt}`} className="panel grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className="min-w-0">
                  <h3 className="text-2xl">{p.published.title}</h3>
                  <p className="text-soft">{p.studio}, the game itself stays the same</p>
                  <p className="text-sm text-muted tabular-nums">{time(p.submittedAt)}</p>
                  <PageChanges before={p.published} after={p.details} />
                </div>
                <form onSubmit={(event) => {
                  event.preventDefault();
                  const form = Object.fromEntries(new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter));
                  void post(`games/${p.id}/page`, { ...form, submittedAt: p.submittedAt });
                }}>
                  <label className="block"><span className="font-semibold">Note to the developer</span><textarea name="note" rows={4} maxLength={2000} className="field mt-1.5" /></label>
                  <p className="mt-1 text-sm text-muted">Needed unless you approve</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button name="decision" value="approved" className="btn btn-primary" disabled={busy}>Approve the page</button>
                    <button name="decision" value="changes_requested" className="btn" disabled={busy}>Ask for changes</button>
                  </div>
                </form>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title={`Waiting for checks: ${data.uploads.length}`}>
        {!data.uploads.length && <p className="text-soft">Nothing is waiting.</p>}
        {data.uploads.length > 0 && (
          <>
            <p className="mb-3 text-soft">The processor on your computer takes them one after the other. If this list does not get shorter, start it.</p>
            <ul className="panel divide-y divide-line">
              {data.uploads.map((u) => (
                <li key={u.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                  <span className="min-w-0 flex-1 truncate font-semibold">{u.slug}</span>
                  <span className="text-soft">{u.worker ? `${u.stage}, on ${u.worker}` : "waiting"}{u.attempts > 1 && `, try ${u.attempts}`}</span>
                  <span className="text-sm text-muted tabular-nums">{time(u.createdAt)}</span>
                  {u.lastError && <span className="w-full text-sm break-words text-bad">{u.lastError}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
      <Section title={`Open reports: ${data.reports.length}`}>
        {!data.reports.length && <p className="text-soft">No open reports.</p>}
        <ul className="panel divide-y divide-line empty:hidden">
          {data.reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start gap-4 py-3">
              <div className="min-w-0 flex-1"><p><span className="font-semibold">{r.slug}</span>, {r.reason}</p><p className="break-words whitespace-pre-line text-soft">{r.details || "No details given"}</p><p className="text-sm text-muted">{time(r.createdAt)}</p></div>
              <button type="button" className="btn btn-small" disabled={busy} onClick={() => post(`reports/${r.id}/resolve`)}>Mark as handled</button>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={`Copyright claims: ${data.claims.length}`}>
        {!data.claims.length && <p className="text-soft">No open claims.</p>}
        <ul className="space-y-4">
          {data.claims.map((c) => (
            <li key={c.id} className="panel grid gap-6 lg:grid-cols-[1fr_320px]">
              <div className="min-w-0">
                <h3 className="text-2xl">{c.slug}</h3>
                <p className="text-soft">{c.studio}{c.earlier > 0 && <span className="font-semibold text-bad">, {c.earlier} earlier {c.earlier === 1 ? "claim" : "claims"} accepted</span>}</p>
                <p className="mt-4 break-words whitespace-pre-line">{c.work}</p>
                <p className="mt-3 text-sm break-words text-muted">{c.name}, {c.email}, {time(c.createdAt)}</p>
                {c.status === "suspended" && <p className="mt-2 text-sm text-muted">This game is already switched off.</p>}
              </div>
              <form onSubmit={(event) => {
                event.preventDefault();
                const form = Object.fromEntries(new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter));
                if (form.decision === "accepted" && !confirm(`Take ${c.slug} down? It goes offline at once.`)) return;
                void post(`takedowns/${c.id}`, form);
              }}>
                <label className="block"><span className="font-semibold">Note</span><textarea name="note" rows={4} maxLength={2000} className="field mt-1.5" /></label>
                <p className="mt-1 text-sm text-muted">Needed when you refuse. After a takedown, the developer reads it too</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button name="decision" value="accepted" className="btn text-bad" disabled={busy}>Take the game down</button>
                  <button name="decision" value="refused" className="btn" disabled={busy}>Refuse</button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Recent actions">
        <ul className="panel space-y-1 text-soft empty:hidden">{data.log.map((l) => <li key={l.id} className="flex flex-wrap gap-x-4"><span className="w-32 text-muted tabular-nums">{time(l.createdAt)}</span><span>{l.actor ?? "Deleted account"}</span><span className="font-mono text-[13px]">{l.action}</span><span className="min-w-0 break-words text-text">{l.about}</span></li>)}</ul>
      </Section>
    </>
  );
}
