"use client";

import { useUser } from "@hiii/ui/hooks";
import { Wordmark } from "@hiii/ui/trio";
import { Library, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";

export function Header() {
  const user = useUser();
  const path = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-page">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" aria-label="hiiigames home" className="shrink-0">
          <span className="hidden sm:block"><Wordmark /></span><span className="sm:hidden"><Wordmark suffix="" /></span>
        </Link>
        <form action="/search" role="search" className="relative mx-auto w-full max-w-md">
          <Search size={18} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input name="q" type="search" aria-label="Search games" placeholder="Search" maxLength={60} className="field h-10 pl-10" />
        </form>
        <nav aria-label="Your account" className="flex shrink-0 items-center gap-1">
          <Link href="/library" className="flex h-10 items-center gap-2 rounded-control px-3 text-soft transition-colors hover:text-text">
            <Library size={18} strokeWidth={1.75} aria-hidden /><span className="hidden md:inline">Library</span><span className="sr-only md:hidden">Library</span>
          </Link>
          {user ? (
            <Link href="/account" aria-label="Your account" className="grid size-9 place-items-center rounded-control bg-raised font-medium">{user.name.slice(0, 1).toUpperCase()}</Link>
          ) : (
            <Link href={`/signin?next=${encodeURIComponent(path)}`} className={`btn h-9 px-3 ${user === undefined ? "invisible" : ""}`}>Sign in</Link>
          )}
        </nav>
      </div>
      <nav aria-label="Categories" className="scroll-row mx-auto max-w-[1440px] px-2 sm:px-4">
        <ul className="flex w-max">
          {CATEGORIES.map(({ id, name, Icon }) => {
            const active = path === `/category/${id}`;
            return (
              <li key={id}>
                <Link href={`/category/${id}`} aria-current={active ? "page" : undefined} className={`flex h-11 items-center gap-2 border-b-2 px-3 whitespace-nowrap transition-colors ${active ? "border-sun text-text" : "border-transparent text-soft hover:text-text"}`}>
                  <Icon size={16} strokeWidth={1.75} aria-hidden /> {name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
