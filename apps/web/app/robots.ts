import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.SITE_ORIGIN ?? "http://localhost:3000";
  return { rules: { userAgent: "*", disallow: ["/api/", "/account", "/library", "/signin", "/reset-password", "/search"] }, sitemap: `${site}/sitemap.xml` };
}
