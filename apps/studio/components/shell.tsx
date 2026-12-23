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

  const brand = <Link href="/" className="flex items-end gap-2" aria-label="hiiigames Studio"><Wordmark /><span className="pb-0.5 text-soft">Studio</span></Link>;
  if (open) return <div className="px-4 pt-8"><div className="mx-auto max-w-sm">{brand}</div><main>{children}</main></div>;
  if (!user) return null;

  const items: [string, string, LucideIcon][] = [["/", "Games", Gamepad2], ["/games/new", "New game", Plus], ["/account", "Account", UserRound]];
  if (reviews && user.role === "admin") items.push(["/review", "Review", ClipboardCheck]);
  const row = "flex h-9 shrink-0 items-center gap-2.5 rounded-control px-2.5 transition-colors";

  return (
    <Me value={user}>
      <div className="md:grid md:min-h-svh md:grid-cols-[248px_1fr]">
        <aside className="border-line px-4 pt-5 max-md:border-b md:sticky md:top-0 md:flex md:h-svh md:flex-col md:border-r md:pb-4">
          <div className="px-2.5">{brand}</div>
          <nav aria-label="Studio" className="scroll-row mt-5 flex gap-1 max-md:pb-3 md:flex-col">
            {items.map(([href, label, Icon]) => {
              const active = path === href || (href === "/" && /^\/games\/(?!new)/.test(path));
              return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${row} ${active ? "bg-raised text-text" : "text-soft hover:text-text"}`}><Icon size={16} strokeWidth={1.75} aria-hidden />{label}</Link>;
            })}
          </nav>
          <nav aria-label="Help" className="mt-auto flex-col gap-1 max-md:hidden md:flex">
            <a href={`${siteOrigin}/developers#sdk`} className={`${row} text-soft hover:text-text`}><BookOpen size={16} strokeWidth={1.75} aria-hidden />SDK</a>
            <a href={siteOrigin} className={`${row} text-soft hover:text-text`}><ExternalLink size={16} strokeWidth={1.75} aria-hidden />Player site</a>
          </nav>
        </aside>
        <main className="min-w-0 px-4 py-8 sm:px-8"><div className="mx-auto max-w-[1200px]">{children}</div></main>
      </div>
    </Me>
  );
}
