import { useUser } from "@hiii/ui/hooks";
import { Wordmark } from "@hiii/ui/trio";
import { Gamepad2, Heart, House, Menu, UserRound } from "lucide-react";
import { Link, useLocation } from "react-router";
import { SearchBox } from "./search-box";
import { Surprise } from "./surprise";
import { GUEST_MODE } from "@/lib/features";

export function Header({ onMenu }: { onMenu: () => void }) {
  const user = useUser();
  const path = useLocation().pathname;
  return (
    <header className="site-head sticky top-0 z-40">
      <div className="flex h-18 items-center gap-2.5 px-3 sm:gap-4 sm:px-6 lg:grid lg:h-22 lg:grid-cols-[1fr_minmax(0,620px)_1fr] lg:gap-8">
        <div className="flex shrink-0 items-center gap-2.5">
          <button type="button" aria-label="Menu" onClick={onMenu} className="grid size-11 shrink-0 place-items-center rounded-xl transition-colors hover:bg-white/14 lg:hidden"><Menu size={25} strokeWidth={2.5} aria-hidden /></button>
          <Link to="/" aria-label="hiiigames home" className="shrink-0 lg:origin-left lg:scale-125"><span className="hidden sm:block"><Wordmark /></span><span className="sm:hidden"><Wordmark suffix="" /></span></Link>
        </div>
        <SearchBox />
        {!GUEST_MODE && <nav aria-label="Your account" className="ml-auto flex shrink-0 items-center gap-2.5">
          <Surprise className="btn h-13 px-5 max-xl:hidden" iconSize={21} />
          {user ? (
            <Link to="/account" aria-label="Your account" className="flex h-11 items-center gap-3 rounded-[14px] bg-white px-1.5 font-bold text-ink lg:h-13 lg:pr-5"><span className="grid size-8 place-items-center rounded-[9px] bg-sun lg:size-10">{user.name.slice(0, 1).toUpperCase()}</span><span className="max-w-32 truncate max-lg:hidden">{user.name}</span></Link>
          ) : (
            <Link to={`/signin?next=${encodeURIComponent(path)}`} className={`btn btn-primary max-sm:px-4 lg:h-13 lg:px-7 ${user === undefined ? "invisible" : ""}`}>Sign in</Link>
          )}
        </nav>}
      </div>
    </header>
  );
}

/** Within reach of a thumb. Only on small screens. */
export function Dock() {
  const path = useLocation().pathname;
  const item = "flex h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold text-soft transition-colors aria-[current=page]:bg-white aria-[current=page]:text-ink";
  const link = (href: string, label: string, Icon: typeof House) => (
    <Link to={href} aria-current={path === href ? "page" : undefined} className={item}><Icon size={21} strokeWidth={2.25} aria-hidden />{label}</Link>
  );
  return (
    <nav aria-label="Main" className={`fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-30 grid ${GUEST_MODE ? "grid-cols-3" : "grid-cols-5"} gap-1 rounded-[22px] bg-[#1b202d]/94 p-1.5 shadow-[0_14px_34px_-8px_#000] backdrop-blur-xl lg:hidden`}>
      {link("/", "Home", House)}{link("/search", "Games", Gamepad2)}<Surprise className={item} label="Surprise" iconSize={21} />{!GUEST_MODE && <>{link("/library", "Library", Heart)}{link("/account", "You", UserRound)}</>}
    </nav>
  );
}
