type Settings = Record<string, string | undefined>;

/** Where the team works. On workers.dev it follows from the Studio's address, so nobody has to write it down. With a domain of our own, ADMIN_ORIGIN says it. */
export const adminOrigin = ({ ADMIN_ORIGIN, STUDIO_ORIGIN = "" }: Settings) => ADMIN_ORIGIN || (/^https:\/\/hiii-studio\.[a-z0-9-]+\.workers\.dev$/.test(STUDIO_ORIGIN) ? STUDIO_ORIGIN.replace("//hiii-studio.", "//hiii-admin.") : "");
/** Our sites that may show a game in a frame. */
export const siteOrigins = (settings: Settings) => [settings.SITE_ORIGIN, settings.STUDIO_ORIGIN, adminOrigin(settings)].filter(Boolean).join(" ");
