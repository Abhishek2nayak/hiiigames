"use client";

import type { User } from "@hiii/ui/client";
import { useUser } from "@hiii/ui/hooks";
import { Wordmark } from "@hiii/ui/trio";
import { BookOpen, ClipboardCheck, ExternalLink, Gamepad2, type LucideIcon, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useEffect } from "react";

const Me = createContext<User | null>(null);
/** The signed-in person. Only used inside pages that need an account. */
export const useMe = () => useContext(Me)!;

const PUBLIC = ["/signin", "/reset-password", "/agreement"];

export function Shell({ siteOrigin, reviews, children }: { siteOrigin: string; reviews: boolean; children: ReactNode }) {
  const user = useUser();
  const path = usePathname();
  const router = useRouter();
  const open = PUBLIC.includes(path);
  useEffect(() => {
    if (user === null && !open) router.replace(`/signin?next=${encodeURIComponent(path)}`);
  }, [user, open, path, router]);

  const brand = <Link href="/" className="flex items-center gap-2.5" aria-label="hiiigames Studio"><Wordmark /><span className="rounded-lg bg-ink px-2 py-0.5 text-sm font-semibold text-white">Studio</span></Link>;
  if (open) return <div className="px-4 pt-6"><div className="flex justify-center">{brand}</div><main>{children}</main></div>;
  if (!user) return null;

  const items: [string, string, LucideIcon][] = [["/", "Games", Gamepad2], ["/games/new", "New game", Plus], ["/account", "Account", UserRound]];
  if (reviews && user.role === "admin") items.push(["/review", "Review", ClipboardCheck]);
  const row = "flex h-12 shrink-0 items-center gap-2.5 rounded-[15px] px-3 md:gap-3 md:px-4 font-semibold transition-[background-color,transform] duration-200 active:scale-[0.97]";

  return (
    <Me value={user}>
      <div className="md:grid md:min-h-svh md:grid-cols-[272px_1fr]">
        <aside className="z-20 bg-card shadow-[0_5px_0_rgb(16_34_90/0.1)] max-md:sticky max-md:top-0 max-md:rounded-b-[24px] max-md:px-3 max-md:pt-4 md:sticky md:top-4 md:m-4 md:mr-0 md:flex md:h-[calc(100svh-32px)] md:flex-col md:rounded-[28px] md:p-4">
          <div className="px-2">{brand}</div>
          <nav aria-label="Studio" className="scroll-row mt-3 flex gap-1 max-md:pb-3 md:mt-6 md:flex-col">
            {items.map(([href, label, Icon]) => {
              const active = path === href || (href === "/" && /^\/games\/(?!new)/.test(path));
              return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${row} ${active ? "bg-sun" : "hover:bg-raised"}`}><Icon size={20} strokeWidth={2.25} aria-hidden />{label}</Link>;
            })}
          </nav>
          <nav aria-label="Help" className="mt-auto flex-col gap-1 max-md:hidden md:flex">
            <a href={`${siteOrigin}/developers#sdk`} className={`${row} hover:bg-raised`}><BookOpen size={20} strokeWidth={2.25} aria-hidden />SDK</a>
            <a href={siteOrigin} className={`${row} hover:bg-raised`}><ExternalLink size={20} strokeWidth={2.25} aria-hidden />Player site</a>
          </nav>
        </aside>
        <main className="min-w-0 px-3 py-8 sm:px-8"><div className="mx-auto max-w-[1200px]">{children}</div></main>
      </div>
    </Me>
  );
}
