import type { Details } from "@hiii/ui/games";
import { Thumb } from "@hiii/ui/thumb";

const FIELDS: [name: string, value: (d: Details) => string][] = [
  ["Title", (d) => d.title], ["One line about it", (d) => d.tagline], ["Description", (d) => d.description], ["Category", (d) => d.category],
  ["Works on phones", (d) => (d.mobile ? "Yes" : "No")], ["Controls", (d) => d.controls.map((c) => `${c.input}: ${c.action}`).join("\n")],
];

/** Only what is different, with the old text next to the new one. */
export function PageChanges({ before, after }: { before: Details; after: Details }) {
  const changed = FIELDS.filter(([, value]) => value(before) !== value(after));
  const side = "min-w-0 rounded-[14px] px-4 py-3 break-words whitespace-pre-line";
  return (
    <dl className="mt-5 space-y-5">
      {before.cover !== after.cover && (
        <div>
          <dt className="font-semibold">Cover</dt>
          <dd className="mt-1.5 flex flex-wrap gap-4">{([["Now", before], ["New", after]] as const).map(([label, d]) => <figure key={label}><Thumb cover={d.cover} title={d.title} className="w-44" /><figcaption className="mt-1 text-sm text-muted">{label}</figcaption></figure>)}</dd>
        </div>
      )}
      {changed.map(([name, value]) => (
        <div key={name}>
          <dt className="font-semibold">{name}</dt>
          <dd className="mt-1.5 grid gap-2 sm:grid-cols-2">
            <span className={`${side} bg-black/30 text-soft`}><span className="block text-sm text-muted">Now</span>{value(before)}</span>
            <span className={`${side} bg-good/12 shadow-[inset_0_0_0_1px_rgb(70_217_160/0.45)]`}><span className="block text-sm text-good">New</span>{value(after)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
