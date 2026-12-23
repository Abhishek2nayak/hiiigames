/** Settings for the end-to-end tests. Other ports than `pnpm dev`, so both can run at once. */
export const SITE = "http://localhost:3200";
export const STUDIO = "http://localhost:3201";
export const API = "http://localhost:4300";
export const GAMES_PORT = 4200;
export const gameUrl = (id: string) => `http://${id}.localhost:${GAMES_PORT}`;

export const env = {
  SITE_ORIGIN: SITE, STUDIO_ORIGIN: STUDIO, API_ORIGIN: API, API_URL: API, GAMES_ORIGIN_TEMPLATE: gameUrl("{id}"),
  SITE_ORIGINS: `${SITE} ${STUDIO}`, GAMES_PORT: String(GAMES_PORT), DATA_DIR: ".data-e2e", HIII_E2E: "1", ADMIN_ENABLED: "1",
};
export const ADMIN = "admin@example.com";
export const PASSWORD = "correct horse battery";
