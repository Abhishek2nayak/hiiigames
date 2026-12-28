import type { User } from "@hiii/ui/client";
import { useUser } from "@hiii/ui/hooks";
import { Wordmark } from "@hiii/ui/trio";
import { BookOpen, ChartColumn, ClipboardCheck, ExternalLink, Gamepad2, LibraryBig, type LucideIcon, Plus, UserRound, UsersRound } from "lucide-react";
import { createContext, type ReactNode, useContext, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { Backdrop } from "./backdrop";

const Me = createContext<User | null>(null);
/** The signed-in person. Only used inside pages that need an account. */
export const useMe = () => useContext(Me)!;

const PUBLIC = ["/signin", "/agreement"];

export function Shell({ siteOrigin, reviews, children }: { siteOrigin: string; reviews: boolean; children: ReactNode }) {
  const user = useUser();
  const path = useLocation().pathname;
  const navigate = useNavigate();
  const open = PUBLIC.includes(path);
  useEffect(() => {
    if (user === null && !open) navigate(`/signin?next=${encodeURIComponent(path)}`, { replace: true });
  }, [user, open, path, navigate]);

  // On a phone the links are one long row, and the current one can be outside of it.
  useEffect(() => {
    // The braces matter: Chrome gives back a promise here, and React would take it for a clean-up.
    void document.querySelector("nav a[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path, user]);

  const brand = <Link to="/" className="flex items-center gap-2.5" aria-label="hiiigames Studio"><Wordmark /><span className="-skew-x-12 bg-sun px-2.5 py-0.5 text-sm font-bold text-ink">Studio</span></Link>;
  if (open) return <div className="px-4 pt-6 sm:px-8"><Backdrop /><div className="mx-auto flex max-w-[1240px] max-lg:justify-center">{brand}</div><main>{children}</main></div>;
  if (!user) return null;

  const items: [string, string, LucideIcon][] = [["/", "Games", Gamepad2], ["/games/new", "New game", Plus], ["/account", "Account", UserRound]];
  const team: typeof items = [];
  if (reviews && user.role !== "player") {
    team.push(["/admin", "Visitors", ChartColumn], ["/admin/games", "All games", LibraryBig]);
    if (user.role !== "viewer") team.push(["/review", "Review", ClipboardCheck]);
    if (user.role === "admin") team.push(["/admin/team", "Team", UsersRound]);
  }
  const row = "flex h-12 shrink-0 items-center gap-2.5 rounded-[15px] px-3 md:gap-3 md:px-4 font-semibold transition-[background-color,transform] duration-200 active:scale-[0.97]";

  return (
    <Me value={user}>
      <Backdrop />
      <div className="md:grid md:min-h-svh md:grid-cols-[272px_1fr]">
        <aside className="z-20 bg-[#0d0f1a]/85 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] backdrop-blur-2xl max-md:sticky max-md:top-0 max-md:rounded-b-[24px] max-md:px-3 max-md:pt-4 md:sticky md:top-4 md:m-4 md:mr-0 md:flex md:h-[calc(100svh-32px)] md:flex-col md:rounded-[28px] md:p-4">
          <div className="px-2">{brand}</div>
          <nav aria-label="Studio" className="scroll-row mt-3 flex gap-1 max-md:pb-3 md:mt-6 md:flex-col">
            {[...items, ...team].map(([href, label, Icon]) => {
              const active = path === href || (href === "/" && /^\/games\/(?!new)/.test(path));
              return <Link key={href} to={href} aria-current={active ? "page" : undefined} className={`${row} ${href === team[0]?.[0] ? "max-md:ml-4 md:mt-5" : ""} ${active ? "bg-sun text-ink" : "text-soft hover:bg-white/10 hover:text-white"}`}><Icon size={20} strokeWidth={2.25} aria-hidden />{label}</Link>;
            })}
          </nav>
          <nav aria-label="Help" className="mt-auto flex-col gap-1 max-md:hidden md:flex">
            <a href={`${siteOrigin}/developers#sdk`} className={`${row} text-soft hover:bg-white/10 hover:text-white`}><BookOpen size={20} strokeWidth={2.25} aria-hidden />SDK</a>
            <a href={siteOrigin} className={`${row} text-soft hover:bg-white/10 hover:text-white`}><ExternalLink size={20} strokeWidth={2.25} aria-hidden />Player site</a>
          </nav>
        </aside>
        <main className="min-w-0 px-3 py-8 sm:px-8"><div className="mx-auto max-w-[1200px]">{children}</div></main>
      </div>
    </Me>
  );
}
