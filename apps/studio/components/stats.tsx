"use client";

import { useApi } from "@hiii/ui/hooks";
import { useState } from "react";
import { day, duration, number, percent } from "@/lib/format";
import type { Stats } from "@/lib/types";

/** The next round number that splits into two whole halves. */
function niceTop(value: number) {
  const base = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  return Math.max(2, [1, 2, 4, 6, 10].map((n) => n * base).find((n) => n >= value)!);
}

export function GameStats({ gameId }: { gameId: string }) {
  const { data } = useApi<Stats>(`/v1/studio/games/${gameId}/stats`);
  const [active, setActive] = useState<number | null>(null);
  if (!data) return null;
  const { total, days } = data;
  if (!total.plays) return <p className="text-soft">Nobody has played it in the last 28 days. Numbers appear here after the first play.</p>;
  const top = niceTop(Math.max(...days.map((d) => d.plays)));
  const figures: [string, string][] = [
    ["Plays", number(total.plays)], ["Got past loading", percent(total.loaded, total.plays)],
    ["Median time played", total.medianSeconds === null ? "None yet" : duration(total.medianSeconds)], ["On phones", percent(total.mobile, total.plays)],
    ["Typical loading time", total.loadMs === null ? "None yet" : `${(total.loadMs / 1000).toFixed(1)} s`],
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 xl:grid-cols-5">
        {figures.map(([label, value]) => <div key={label}><dt className="text-soft">{label}</dt><dd className="mt-1 font-display text-3xl tabular-nums">{value}</dd></div>)}
      </dl>
      <figure className="mt-8">
        <figcaption className="font-semibold">Plays per day, last 28 days</figcaption>
        <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-3">
          <div className="flex h-60 flex-col justify-between text-right text-sm leading-none text-muted tabular-nums"><span>{number(top)}</span><span>{number(top / 2)}</span><span>0</span></div>
          <div className="relative h-60" onPointerLeave={() => setActive(null)}>
            {[0, 50, 100].map((y) => <span key={y} className="absolute inset-x-0 h-px bg-line" style={{ top: `${y}%` }} />)}
            <div className="absolute inset-0 flex">
              {days.map((d, i) => (
                <div key={d.date} className="flex h-full flex-1 items-end px-px sm:px-0.5" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
                  <span className={`mx-auto w-full max-w-6 rounded-t transition-colors ${active === null || active === i ? "bg-royal" : "bg-royal/35"}`} style={{ height: `${(d.plays / top) * 100}%` }} />
                </div>
              ))}
            </div>
            {active !== null && (
              <div className="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-xl bg-ink px-3 py-1.5 text-white whitespace-nowrap" style={active < 14 ? { left: `${(active / 28) * 100}%` } : { right: `${((27 - active) / 28) * 100}%` }}>
                <span className="font-medium tabular-nums">{number(days[active]!.plays)}</span> <span>on {day(days[active]!.date)}</span>
              </div>
            )}
          </div>
          <div className="col-start-2 mt-2 flex justify-between text-sm text-muted"><span>{day(days[0]!.date)}</span><span>{day(days[14]!.date)}</span><span>Today</span></div>
        </div>
        <details className="mt-4 text-soft">
          <summary className="cursor-pointer">Show as a table</summary>
          <table className="mt-2 tabular-nums"><thead><tr className="text-left text-muted"><th className="pr-8 font-normal">Day (UTC)</th><th className="text-right font-normal">Plays</th></tr></thead>
            <tbody>{days.map((d) => <tr key={d.date}><td className="pr-8">{day(d.date)}</td><td className="text-right">{number(d.plays)}</td></tr>)}</tbody></table>
        </details>
      </figure>
    </>
  );
}
