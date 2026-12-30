/** Settings for the end-to-end tests. Another port than `pnpm dev`, so both can run at once. */
export const PORT = 3200;
export const SITE = `http://localhost:${PORT}`;
export const STUDIO = `http://studio.localhost:${PORT}`;
export const ADMIN_SITE = `http://admin.localhost:${PORT}`;
export const gameUrl = (id: string) => `http://${id}.localhost:${PORT}`;
/** Takes the emails. It opens once everything else is ready. */
export const MAILBOX = "http://127.0.0.1:3201";
/** The addresses, for the build and for the platform. */
export const SETTINGS = { SITE_ORIGIN: SITE, STUDIO_ORIGIN: STUDIO, ADMIN_ORIGIN: ADMIN_SITE, GAMES_ORIGIN_TEMPLATE: gameUrl("{id}") };
export const ADMIN = "hiiigamesteam@gmail.com";

/** The texts sent to one address, oldest first. */
export const mails = async (to: string) =>
  (await (
    await fetch(`${MAILBOX}/?to=${encodeURIComponent(to)}`)
  ).json()) as string[];
