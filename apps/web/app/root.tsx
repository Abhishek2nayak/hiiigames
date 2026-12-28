import { EarlyPresses } from "@hiii/ui/early";
import { fontLinks } from "@hiii/ui/fonts";
import { ToyDefs } from "@hiii/ui/toys";
import { Wordmark } from "@hiii/ui/trio";
import type { ReactNode } from "react";
import { isRouteErrorResponse, Link, Links, Outlet, Scripts, ScrollRestoration } from "react-router";
import { Dock, Header } from "@/components/header";
import { LoadError } from "@/components/load-error";
import { NotFound } from "@/components/not-found";
import { CONTACT, GOOGLE, SITE, STUDIO, TURNSTILE } from "@/lib/env.server";
import { pictures } from "@/lib/pictures.server";
import { useSite } from "@/lib/site";
import { GUEST_MODE } from "@/lib/features";
import type { Route } from "./+types/root";
import "./globals.css";

export const links = () => [...fontLinks, { rel: "icon", href: "/icon.svg", type: "image/svg+xml" }];
export const loader = () => ({ site: SITE, studio: STUDIO, contact: CONTACT, google: GOOGLE, turnstile: TURNSTILE, pictures: pictures() });

/** Around every page, also when one is missing or breaks. */
export function Layout({ children }: { children: ReactNode }) {
  const { studio, contact, turnstile } = useSite();
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#4fd2f5" />
        <Links />
      </head>
      <body className="flex min-h-svh flex-col">
        <EarlyPresses />
        <ToyDefs />
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="mt-20 rounded-t-[36px] bg-ink text-white max-md:pb-24">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-10 gap-y-6 px-6 py-10">
            <Link to="/" aria-label="hiiigames, back to the start"><Wordmark /></Link>
            <nav aria-label="About" className="flex flex-wrap gap-x-7 gap-y-1 font-medium [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:text-sun">
              <Link to="/developers">{GUEST_MODE ? "About this launch" : "For developers"}</Link>{!GUEST_MODE && <a href={studio}>Developer Studio</a>}<Link to="/rules">Content rules</Link><Link to="/copyright">Copyright</Link><Link to="/privacy">Privacy</Link>{GUEST_MODE && turnstile ? <Link to="/contact">Contact</Link> : contact && <a href={`mailto:${contact}`}>Contact</a>}
            </nav>
          </div>
        </footer>
        <Dock />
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
  return isRouteErrorResponse(error) && error.status === 404 ? <NotFound /> : <LoadError />;
}
