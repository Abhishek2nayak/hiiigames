const numbers = new Intl.NumberFormat("en-US");
const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
export const count = (n: number) => numbers.format(n);
export const compact = (n: number) => short.format(n);
export const megabytes = (bytes: number) => (bytes < 100_000 ? "under 0.1 MB" : `${(bytes / 1024 ** 2).toFixed(1)} MB`);
export const seconds = (ms: number) => (ms < 1000 ? "under 1 second" : `${(ms / 1000).toFixed(1)} seconds`);
