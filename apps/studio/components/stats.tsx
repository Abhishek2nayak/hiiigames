import { useApi } from "@hiii/ui/hooks";
import { duration, number, percent } from "@/lib/format";
import type { Stats } from "@/lib/types";
import { DayBars } from "./day-bars";

export function GameStats({ gameId }: { gameId: string }) {
  const { data } = useApi<Stats>(`/v1/studio/games/${gameId}/stats`);
  if (!data) return null;
  const { total, days } = data;
  if (!total.plays) return <p className="text-soft">Nobody has played it in the last 28 days. Numbers appear here after the first play.</p>;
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
      <div className="mt-8"><DayBars title="Plays per day, last 28 days" unit="Plays" days={days.map((d) => ({ date: d.date, value: d.plays }))} /></div>
    </>
  );
}
