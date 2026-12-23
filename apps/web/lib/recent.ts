const KEY = "recent-games";

/** Guests' history stays on their own device. */
export function readRecent(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string" && /^[a-z0-9-]{1,63}$/.test(s)) : [];
  } catch {
    return [];
  }
}
export function addRecent(slug: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([slug, ...readRecent().filter((s) => s !== slug)].slice(0, 10)));
  } catch {
    // Private mode without storage: there is simply no history.
  }
}
