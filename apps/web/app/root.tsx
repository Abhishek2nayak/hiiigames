import { EarlyPresses } from "@hiii/ui/early";
import { fontLinks } from "@hiii/ui/fonts";
import { ToyDefs } from "@hiii/ui/toys";
import { Wordmark } from "@hiii/ui/trio";
import { type ReactNode, useEffect, useRef } from "react";
import { isRouteErrorResponse, Link, Links, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";
import { Dock, Header } from "@/components/header";
import { LoadError } from "@/components/load-error";
import { NotFound } from "@/components/not-found";
import { Drawer, Side } from "@/components/side";
import { CATEGORIES } from "@/lib/categories";
import { CONTACT, GOOGLE, SITE, STUDIO, TURNSTILE } from "@/lib/env.server";
import { pictures } from "@/lib/pictures.server";
import { useSite } from "@/lib/site";
import { noticeVisit } from "@/lib/visit";
import { GUEST_MODE } from "@/lib/features";
import type { Route } from "./+types/root";
import "./globals.css";

export const links = () => [...fontLinks, { rel: "icon", href: "/icon.svg", type: "image/svg+xml" }];
export const loader = () => ({ site: SITE, studio: STUDIO, contact: CONTACT, google: GOOGLE, turnstile: TURNSTILE, pictures: pictures() });

/** Around every page, also when one is missing or breaks. */
export function Layout({ children }: { children: ReactNode }) {
  const { studio, contact, turnstile } = useSite();
  const { pathname } = useLocation();
  useEffect(noticeVisit, [pathname]);
  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0c0e15" />
        <Links />
      </head>
      <body className="flex min-h-svh flex-col">
        <EarlyPresses />
        <ToyDefs />
        <Header onMenu={() => drawer.current?.showModal()} />
        <Side />
        <Drawer dialog={drawer} />
        <main className="beside flex-1">{children}</main>
        <footer className="beside mt-20 border-t border-line max-lg:pb-24">
          <div className="mx-auto grid max-w-[1520px] gap-x-16 gap-y-8 px-4 py-10 sm:px-8 md:grid-cols-[1fr_auto_auto]">
            <div>
              <Link to="/" aria-label="hiiigames, back to the start" className="inline-block"><Wordmark /></Link>
              <p className="mt-3 max-w-xs text-soft">Free games in your browser. No download, no sign-up, no ad before you play.</p>
            </div>
            <nav aria-label="Categories in the footer" className="grid grid-cols-2 content-start gap-x-10 text-soft [&_a]:inline-flex [&_a]:min-h-9 [&_a]:items-center [&_a:hover]:text-text">
              {CATEGORIES.map((c) => <Link key={c.id} to={`/category/${c.id}`}>{c.name}</Link>)}
            </nav>
            <nav aria-label="About" className="grid grid-cols-2 content-start gap-x-10 text-soft [&_a]:inline-flex [&_a]:min-h-9 [&_a]:items-center [&_a:hover]:text-text">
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
