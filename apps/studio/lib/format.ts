const numbers = new Intl.NumberFormat("en-IN");
const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const times = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export const number = (n: number) => numbers.format(n);
export const date = (iso: string) => dates.format(new Date(iso));
export const time = (iso: string) => times.format(new Date(iso));
/** A day from the statistics. Those are counted in UTC. */
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const size = (bytes: number) => (bytes < 1024 ** 2 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`);
export const duration = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);
export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "None yet");
