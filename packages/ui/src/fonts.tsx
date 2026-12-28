import bagel from "@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2?url";
import figtree from "@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url";
import saira from "@fontsource-variable/saira/files/saira-latin-wdth-normal.woff2?url";

/** Fetched early, so the text does not change its look after the page opens. */
export const fontLinks = [bagel, figtree, saira].map((href) => ({ rel: "preload", as: "font", type: "font/woff2", crossOrigin: "anonymous" as const, href }));
