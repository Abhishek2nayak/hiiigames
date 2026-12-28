import { useUser } from "@hiii/ui/hooks";
import { Wordmark } from "@hiii/ui/trio";
import { Gamepad2, Heart, House, Search, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Surprise } from "./surprise";
import { GUEST_MODE } from "@/lib/features";

export function Header() {
  const user = useUser();
  const path = useLocation().pathname;
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 rounded-[22px] bg-card pr-2.5 pl-4 shadow-[0_5px_0_rgb(16_34_90/0.14)] sm:gap-6 sm:pl-5">
        <Link to="/" aria-label="hiiigames home" className="shrink-0">
          <span className="hidden sm:block"><Wordmark /></span><span className="sm:hidden"><Wordmark suffix="" /></span>
        </Link>
        <form action="/search" role="search" className="relative mx-auto w-full max-w-md">
          <Search size={20} strokeWidth={2.25} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input name="q" type="search" aria-label="Search games" placeholder="Search games" maxLength={60} className="field h-11 bg-raised pl-11 shadow-none" />
        </form>
        {!GUEST_MODE && <nav aria-label="Your account" className="flex shrink-0 items-center gap-2">
          <Link to="/library" className="hidden h-11 items-center gap-2 rounded-control px-3 font-semibold transition-colors hover:bg-raised md:flex"><Heart size={20} strokeWidth={2.25} aria-hidden />Library</Link>
          {user ? (
            <Link to="/account" aria-label="Your account" className="grid size-11 place-items-center rounded-control bg-royal font-display text-lg text-white">{user.name.slice(0, 1).toUpperCase()}</Link>
          ) : (
            <Link to={`/signin?next=${encodeURIComponent(path)}`} className={`btn btn-primary px-4 ${user === undefined ? "invisible" : ""}`}>Sign in</Link>
          )}
        </nav>}
      </div>
    </header>
  );
}

/** Within reach of a thumb. Only on small screens. */
export function Dock() {
  const path = useLocation().pathname;
  const item = "flex h-14 flex-col items-center justify-center gap-0.5 rounded-[18px] text-xs font-semibold transition-[background-color,transform] duration-200 active:scale-90 aria-[current=page]:bg-sun";
  const link = (href: string, label: string, Icon: typeof House) => (
    <Link to={href} aria-current={path === href ? "page" : undefined} className={item}><Icon size={22} strokeWidth={2.25} aria-hidden />{label}</Link>
  );
  return (
    <nav aria-label="Main" className={`fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-30 grid ${GUEST_MODE ? "grid-cols-3" : "grid-cols-5"} gap-1 rounded-[26px] bg-card p-1.5 shadow-[0_5px_0_rgb(16_34_90/0.25),0_0_0_1.5px_rgb(16_34_90/0.08)] md:hidden`}>
      {link("/", "Home", House)}{link("/search", "Games", Gamepad2)}<Surprise className={item} label="Surprise" />{!GUEST_MODE && <>{link("/library", "Library", Heart)}{link("/account", "You", UserRound)}</>}
    </nav>
  );
}
