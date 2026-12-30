import { EarlyPresses } from "@hiii/ui/early";
import { fontLinks } from "@hiii/ui/fonts";
import { pictures } from "@hiii/ui/server/pictures";
import { ToyDefs } from "@hiii/ui/toys";
import type { ReactNode } from "react";
import { isRouteErrorResponse, Links, Outlet, Scripts, ScrollRestoration } from "react-router";
import { Shell } from "@/components/shell";
import type { Route } from "./+types/root";
import "./globals.css";

export const links = () => [...fontLinks, { rel: "icon", href: "/icon.svg", type: "image/svg+xml" }];
/** Read while building. The pages are plain files. */
export const loader = () => ({ siteOrigin: process.env.SITE_ORIGIN ?? "http://localhost:3000", turnstile: process.env.TURNSTILE_SITE_KEY ?? "", welcome: pictures().welcome ?? null });
/** The same on every page, so it is never asked for again. */
export const shouldRevalidate = () => false;

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#07080f" />
        <meta name="robots" content="noindex, nofollow" />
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
  if (isRouteErrorResponse(error) && error.status === 404) return <><title>Page not found | hiiigames Team</title><h1 className="poster text-5xl">This page isn't here</h1><p className="mt-3 text-soft">The link may be old.</p></>;
  return <><title>hiiigames Team</title><h1 className="text-4xl">This page did not load</h1><p className="mt-1 mb-5 text-soft">Something went wrong on our side. Try again in a moment.</p><button type="button" className="btn btn-primary" onClick={() => location.reload()}>Try again</button></>;
}
