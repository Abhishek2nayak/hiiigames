/**
 * Pages that are the same for everyone. Cloudflare keeps them and answers without running this site at all, which matters
 * because drawing one takes more computing time than the Free plan likes. Its cache does not look at cookies, so a page
 * that shows anything about the visitor must never be added here. Who is signed in is asked by the browser, afterwards.
 */
const SHARED = /^\/(?:_root|developers|rules|privacy|copyright|search|(?:game|category|studio)\/[^/]+)?(?:\.data)?$/;

/**
 * New for a minute. Then the old page is still shown while a new one is made, and for a day when making it fails.
 * A game that is taken down stops at once by itself: its files have their own switch.
 */
export const KEEP = "public, max-age=0, s-maxage=60, stale-while-revalidate=600, stale-if-error=86400";

export const cacheRule = (status: number, path: string) => (status === 200 && SHARED.test(path) ? KEEP : null);
