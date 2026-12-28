import { useApi } from "@hiii/ui/hooks";
import { useState } from "react";
import { Link } from "react-router";
import { DayBars } from "@/components/day-bars";
import { useMe } from "@/components/shell";
import { TeamProblem } from "@/components/team-problem";
import { number, percent } from "@/lib/format";
import type { Numbers } from "@/lib/types";

const KINDS = { visitors: "Visitors", visits: "Visits", plays: "Plays", accounts: "New accounts" };
type Kind = keyof typeof KINDS;
const names = new Intl.DisplayNames("en", { type: "region" });

export default function VisitorsPage() {
  const { data, error } = useApi<Numbers>("/v1/admin/numbers");
  const [kind, setKind] = useState<Kind>("visitors");
  const canReview = useMe().role !== "viewer";
  if (error) return <TeamProblem error={error} />;
  if (!data) return null;
  const { days, now, countries } = data;
  const sum = (what: Kind | "mobile") => days.reduce((all, d) => all + d[what], 0);
  const today = days.at(-1)!, yesterday = days.at(-2)!;
  const visits = sum("visits");
  const todo: [string, number, string][] = [["being checked", now.checks, "/admin/games?show=checks"], ["waiting for review", now.reviews, canReview ? "/review" : "/admin/games?show=review"], [now.reports === 1 ? "open report" : "open reports", now.reports, canReview ? "/review" : ""], [now.claims === 1 ? "copyright claim" : "copyright claims", now.claims, canReview ? "/review" : ""]];
  return (
    <>
      <title>Visitors | hiiigames Studio</title>
      <h1 className="poster studio-title">Visitors</h1>
      <dl className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {(Object.keys(KINDS) as Kind[]).map((k) => (
          <div key={k} className="panel">
            <dt className="text-soft">{KINDS[k]} today</dt>
            <dd className="mt-1"><span className="block font-display text-4xl tabular-nums">{number(today[k])}</span><span className="text-sm text-muted tabular-nums">{number(yesterday[k])} yesterday</span></dd>
          </div>
        ))}
      </dl>

      <ul className="panel mt-4 flex flex-wrap gap-x-8 gap-y-2">
        <li><span className="font-semibold tabular-nums">{number(now.live)}</span> <span className="text-soft">{now.live === 1 ? "game" : "games"} live</span></li>
        <li><span className="font-semibold tabular-nums">{number(now.accounts)}</span> <span className="text-soft">{now.accounts === 1 ? "account" : "accounts"}</span></li>
        {todo.map(([label, count, to]) => {
          const text = <><span className="font-semibold text-text tabular-nums">{number(count)}</span> {label}</>;
          return <li key={label} className="text-soft">{to && count ? <Link to={to} className="underline decoration-line underline-offset-4 hover:decoration-current">{text}</Link> : text}</li>;
        })}
      </ul>

      <section className="panel mt-4 sm:p-8">
        <div role="group" aria-label="What to show" className="mb-6 flex flex-wrap gap-2">
          {(Object.keys(KINDS) as Kind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`btn btn-small ${kind === k ? "btn-primary" : ""}`}>{KINDS[k]}</button>)}
        </div>
        <DayBars title={`${KINDS[kind]} per day, last 28 days`} unit={KINDS[kind]} days={days.map((d) => ({ date: d.date, value: d[kind] }))} />
        <p className="mt-4 max-w-2xl text-sm text-muted">A visitor is one browser on one day. Coming back after half an hour is another visit. Days begin at midnight UTC, which is 5:30 in the morning in India.</p>
      </section>

      <section className="panel mt-4 sm:p-8">
        <h2 className="text-2xl">Where visits come from</h2>
        <p className="mt-1 text-soft">Last 28 days: {number(visits)} {visits === 1 ? "visit" : "visits"}{visits > 0 && `, ${percent(sum("mobile"), visits)} on phones and tablets`}.</p>
        <ul className="mt-5 space-y-3 empty:hidden">
          {countries.map((c) => (
            <li key={c.country} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-4">
              <span className="truncate">{c.country ? names.of(c.country) : "Unknown"}</span>
              <span className="h-2.5"><span className="block h-full min-w-1 rounded-r bg-sun" style={{ width: `${(c.visits / countries[0]!.visits) * 100}%` }} /></span>
              <span className="tabular-nums">{number(c.visits)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
