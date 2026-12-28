import { api } from "@hiii/ui/client";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { CATEGORIES, categoryName } from "@/lib/categories";
import { gameTint } from "@/lib/tint";
import type { Game } from "@/lib/types";
import { Cover } from "./cover";
import { Glyph } from "./glyph";

const IDEAS = ["snake", "carrom", "puzzle", "racing", "kites", "word games"];
const IDEA_MS = 2600;

/** Finds games while you type. Enter still opens the full results. "/" jumps here from anywhere. */
export function SearchBox() {
  const [games, setGames] = useState<Game[]>([]);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [idea, setIdea] = useState(0);
  const asked = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const { key } = useLocation();
  useEffect(() => { setOpen(false); setText(""); }, [key]);
  useEffect(() => {
    const slash = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || (event.target as Element).closest?.("input, textarea, select, dialog")) return;
      event.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", slash);
    return () => removeEventListener("keydown", slash);
  }, []);
  useEffect(() => {
    if (open || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIdea((n) => (n + 1) % IDEAS.length), IDEA_MS);
    return () => clearInterval(timer);
  }, [open]);
  const start = () => {
    setOpen(true);
    if (asked.current) return;
    asked.current = true;
    api<{ games: Game[] }>("/v1/games?limit=60").then((r) => setGames(r.games), () => { asked.current = false; });
  };
  const word = text.trim().toLowerCase();
  const found = games.filter((g) => `${g.title} ${categoryName(g.category)} ${g.tagline}`.toLowerCase().includes(word)).slice(0, 6);

  return (
    <form action="/search" role="search" className="search relative w-full" onFocus={start}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); input.current?.blur(); } }}>
      <div className="search-ring relative flex h-12 items-center rounded-[17px] p-[2px] lg:h-14 lg:rounded-[19px]">
        <div className="relative flex h-full w-full items-center rounded-[15px] bg-[#0e111b] lg:rounded-[17px]">
          <Search size={21} strokeWidth={2.75} aria-hidden className="pointer-events-none ml-3.5 shrink-0 text-sun max-sm:hidden lg:ml-4.5" />
          <input ref={input} name="q" type="search" aria-label="Search games" autoComplete="off" maxLength={60} value={text} onChange={(event) => { setText(event.target.value); setOpen(true); }}
            className="h-full w-full min-w-0 bg-transparent px-3.5 text-base font-semibold text-white outline-none lg:text-[17px] [&::-webkit-search-cancel-button]:hidden" />
          {!text && <span aria-hidden className="pointer-events-none absolute left-3.5 flex gap-1.5 font-semibold whitespace-nowrap text-soft sm:left-12 lg:left-[53px] lg:text-[17px]">Search <span className="h-6 overflow-hidden text-white max-sm:hidden"><span key={idea} className="idea block">{IDEAS[idea]}</span></span></span>}
          <kbd className="mr-2 hidden size-8 shrink-0 place-items-center rounded-lg bg-white/10 font-sans text-sm font-bold text-soft xl:grid">/</kbd>
          <button aria-label="Search" className="mr-1.5 h-10 shrink-0 rounded-xl bg-sun px-5 font-bold text-ink transition-[transform,background-color] hover:bg-[#ffd457] active:scale-95 max-lg:hidden">Go</button>
        </div>
      </div>
      {open && (
        <div className="search-panel absolute inset-x-0 top-[calc(100%+10px)] max-h-[76svh] overflow-y-auto rounded-[22px] bg-[#141824] p-4 shadow-[0_40px_80px_-16px_#000] ring-1 ring-white/12 max-sm:fixed max-sm:inset-x-3 max-sm:top-[72px]">
          {!word && <ul className="mb-4 flex flex-wrap gap-2">{CATEGORIES.map(({ id, name }) => <li key={id}><Link to={`/category/${id}`} className="flex h-11 items-center gap-2 rounded-xl bg-white/7 pr-3.5 pl-1.5 text-[15px] font-semibold transition-colors hover:bg-white/15"><Glyph name={id} className="size-8 rounded-[10px]" />{name}</Link></li>)}</ul>}
          {found.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{found.map((g, i) => (
            <li key={g.id} className="enter min-w-0" style={{ "--i": i * 0.5 } as React.CSSProperties}>
              <Link to={`/game/${g.slug}`} style={gameTint(g)} className="game-card block overflow-hidden rounded-2xl">
                <span className="face block overflow-hidden"><Cover game={g} first className="block aspect-[16/10] w-full" /></span>
                <span className="block truncate px-3 py-2 font-bold">{g.title}</span>
              </Link>
            </li>
          ))}</ul>}
          {word && games.length > 0 && !found.length && <p className="p-2 text-soft">No game matches that. Try a shorter word.</p>}
        </div>
      )}
    </form>
  );
}
