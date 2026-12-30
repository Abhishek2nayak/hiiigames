import { EarlyPresses } from "@hiii/ui/early";
import { fontLinks } from "@hiii/ui/fonts";
import { pictures } from "@hiii/ui/server/pictures";
import { ToyDefs } from "@hiii/ui/toys";
import type { ReactNode } from "react";
import { isRouteErrorResponse, Links, Outlet, Scripts, ScrollRestoration } from "react-router";
import { NotFound } from "@/components/not-found";
import { Shell } from "@/components/shell";
import type { Route } from "./+types/root";
import "./globals.css";

export const links = () => [...fontLinks, { rel: "icon", href: "/icon.svg", type: "image/svg+xml" }];
/** Read while building. The pages are plain files, see react-router.config.ts. */
export const loader = () => ({
  siteOrigin: process.env.SITE_ORIGIN ?? "http://localhost:3000",
  origin: process.env.STUDIO_ORIGIN ?? "http://localhost:3001",
  google: Boolean(process.env.GOOGLE_CLIENT_ID),
  turnstile: process.env.TURNSTILE_SITE_KEY ?? "",
  contact: process.env.CONTACT_EMAIL ?? "",
  pictures: pictures(),
});
/** The same on every page, so it is never asked for again. */
export const shouldRevalidate = () => false;

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#07080f" />
        <Links />
      </head>
      <body>
        <EarlyPresses />
        <ToyDefs />
        <Shell>{children}</Shell>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  return <><title>hiiigames Studio</title><h1 className="text-4xl">This page did not load</h1><p className="mt-1 mb-5 text-soft">Something went wrong on our side. Try again in a moment.</p><button type="button" className="btn btn-primary" onClick={() => location.reload()}>Try again</button></>;
}
