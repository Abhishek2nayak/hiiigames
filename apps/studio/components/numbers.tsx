import { DayBars } from "@hiii/ui/day-bars";
import { duration, number, percent } from "@hiii/ui/format";
import type { Stats, StudioGame } from "@hiii/ui/games";

export const liked = (g: { likes: number; dislikes: number }) => (g.likes + g.dislikes ? percent(g.likes, g.likes + g.dislikes) : "None yet");

export function Numbers({ game, stats: { total, days } }: { game: StudioGame; stats: Stats }) {
  const figures: [name: string, value: string, note: string][] = [
    ["Plays", number(total.plays), "In 28 days"], ["Got past loading", percent(total.loaded, total.plays), "Low means people leave while it loads"],
    ["Median time played", total.medianSeconds === null ? "None yet" : duration(total.medianSeconds), "Half of all plays were longer"], ["Typical loading time", total.loadMs === null ? "None yet" : `${(total.loadMs / 1000).toFixed(1)} s`, "From Play until it is ready"],
    ["On phones", percent(total.mobile, total.plays), "Phones and tablets"], ["Liked it", liked(game), `${number(game.likes)} up, ${number(game.dislikes)} down`],
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-3">
        {figures.map(([name, value, note]) => <div key={name}><dt className="text-soft">{name}</dt><dd className="mt-1"><span className="block font-display text-3xl tabular-nums">{value}</span><span className="text-sm text-muted">{note}</span></dd></div>)}
      </dl>
      {total.plays ? <div className="mt-10"><DayBars title="Plays per day, last 28 days" unit="Plays" days={days.map((d) => ({ date: d.date, value: d.plays }))} /></div>
        : <p className="mt-8 text-soft">Nobody has played it in the last 28 days. Numbers appear here after the first play.</p>}
    </>
  );
}
