import { Backdrop } from "@hiii/ui/backdrop";
import { Brand, Desk, FrontDoor } from "@hiii/ui/desk";
import { Wordmark } from "@hiii/ui/trio";
import { BookOpen, ExternalLink, Gamepad2, Plus, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useSettings } from "@/lib/settings";

const LINKS = [
  { to: "/games", label: "Games", icon: Gamepad2, also: /^\/games\/(?!new)/ }, { to: "/games/new", label: "New game", icon: Plus }, { to: "/account", label: "Account", icon: UserRound },
];

export function Shell({ children }: { children: ReactNode }) {
  const { siteOrigin } = useSettings();
  const path = useLocation().pathname;
  if (path === "/signin") return <FrontDoor name="Studio">{children}</FrontDoor>;
  if (/^\/(games|account)(\/|$)/.test(path)) {
    return <Desk name="Studio" home="/games" links={() => LINKS} help={[{ to: "/docs", label: "Docs", icon: BookOpen }, { to: siteOrigin, label: "Player site", icon: ExternalLink, away: true }]}>{children}</Desk>;
  }
  return <Public>{children}</Public>;
}

/** Around the pages that everybody can read. They ask our API for nothing, not even who is signed in. */
function Public({ children }: { children: ReactNode }) {
  const { siteOrigin, contact } = useSettings();
  const path = useLocation().pathname;
  const quiet = "rounded-[13px] px-3 py-2.5 font-semibold text-soft transition-colors hover:bg-white/10 hover:text-white";
  return (
    <>
      <Backdrop />
      <header className="sticky top-0 z-30 bg-[#07080f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-[1320px] items-center gap-2 px-4 sm:px-8">
          <Brand name="Studio" />
          <nav aria-label="Studio" className="ml-auto flex items-center gap-1">
            <Link to="/docs" aria-current={path.startsWith("/docs") ? "page" : undefined} className={`${quiet} max-sm:hidden aria-[current]:text-white`}>Docs</Link>
            <a href={siteOrigin} className={`${quiet} max-sm:hidden`}>Player site</a>
            <Link to="/games" className="btn btn-primary btn-small ml-2">Open Studio</Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-24 border-t border-white/10 bg-[#07080f]/80">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-start justify-between gap-8 px-4 py-10 sm:px-8">
          <div><Wordmark /><p className="mt-2 text-soft">Free games in the browser, from people who make them.</p></div>
          <nav aria-label="More" className="flex flex-wrap gap-x-8 gap-y-3 text-soft [&_a:hover]:text-white">
            <Link to="/docs">Docs</Link><Link to="/agreement">Developer agreement</Link><a href={`${siteOrigin}/rules`}>Content rules</a><a href={`${siteOrigin}/copyright`}>Copyright</a><a href={`${siteOrigin}/privacy`}>Privacy</a>
            {contact && <a href={`mailto:${contact}`}>Contact</a>}
          </nav>
        </div>
      </footer>
    </>
  );
}
