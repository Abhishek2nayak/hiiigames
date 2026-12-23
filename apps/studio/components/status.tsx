import type { GameStatus, VersionStatus } from "@/lib/types";

const LOOK: Record<GameStatus | VersionStatus, [label: string, dot: string]> = {
  draft: ["Not published", "bg-muted"], live: ["Live", "bg-good"], unpublished: ["Taken down", "bg-muted"], suspended: ["Suspended", "bg-bad"],
  uploading: ["Not uploaded", "bg-muted"], processing: ["Checking", "bg-sun"], failed: ["Check failed", "bg-bad"], ready: ["Ready to submit", "bg-soft"],
  in_review: ["In review", "bg-sun"], changes_requested: ["Changes needed", "bg-bad"], rejected: ["Rejected", "bg-bad"], approved: ["Approved", "bg-good"],
};
export function Status({ value }: { value: GameStatus | VersionStatus }) {
  const [label, dot] = LOOK[value];
  return <span className="inline-flex items-center gap-2 whitespace-nowrap text-soft"><span className={`size-2 rounded-full ${dot}`} />{label}</span>;
}
