import type { GameStatus, VersionStatus } from "@/lib/types";

const grey = "bg-white/14 text-white", yellow = "bg-sun text-ink", green = "bg-[#46d9a0] text-ink", red = "bg-[#ff8d7c] text-ink";
const LOOK: Record<GameStatus | VersionStatus, [label: string, color: string]> = {
  draft: ["Not published", grey], live: ["Live", green], unpublished: ["Taken down", grey], suspended: ["Suspended", red],
  uploading: ["Not uploaded", grey], waiting_for_checks: ["Waiting for checks", yellow], checking: ["Checking", yellow], failed: ["Check failed", red], ready: ["Ready to submit", "bg-[#7fd6f7] text-ink"],
  in_review: ["In review", yellow], changes_requested: ["Changes needed", red], rejected: ["Rejected", red], approved: ["Approved", green],
};
export function Status({ value }: { value: GameStatus | VersionStatus }) {
  const [label, color] = LOOK[value];
  return <span className={`inline-flex h-7 w-fit items-center rounded-[10px] px-2.5 text-sm font-semibold whitespace-nowrap ${color}`}>{label}</span>;
}
