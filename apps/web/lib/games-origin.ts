/** Where games run. Must be a different registered domain from the player site. */
const template = process.env.GAMES_ORIGIN_TEMPLATE ?? "http://{id}.localhost:4000";

export const gameOrigin = (gameId: string) => new URL(template.replace("{id}", gameId)).origin;

/** CSP source that matches every game. */
export const gamesCspSource = template.replace("{id}", "*");
