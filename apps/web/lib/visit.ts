import { api } from "@hiii/ui/client";
import { GUEST_MODE } from "./features";

const KEY = "hiii-last-seen";
const PAUSE = 30 * 60_000;

/** After half an hour away, or on a new day, somebody counts as a new visit. Days are in UTC, like all our numbers. */
export function visitAfter(last: number, now: number) {
  const day = (time: number) => Math.floor(time / 86_400_000);
  const firstToday = day(last) !== day(now);
  return firstToday || now - last > PAUSE ? { firstToday } : null;
}

/** Called on every page. The pages come from a cache, so only the browser knows about a visit. */
export function noticeVisit() {
  if (GUEST_MODE) return;
  let last: number;
  try {
    last = Number(localStorage.getItem(KEY)) || 0;
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    return; // Without storage, every page would look like a new visit.
  }
  const visit = visitAfter(last, Date.now());
  if (visit) void api("/v1/visits", { body: { ...visit, mobile: matchMedia("(pointer: coarse)").matches }, keepalive: true }).catch(() => {});
}
