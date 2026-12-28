import { Wordmark } from "@hiii/ui/trio";
import { X } from "lucide-react";
import { type RefObject, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { CATEGORIES } from "@/lib/categories";
import { GUEST_MODE } from "@/lib/features";
import { Glyph, glyphColor } from "./glyph";

function Items() {
  const { pathname, hash } = useLocation();
  const here = pathname + hash;
  const item = (href: string, label: string, glyph: string) => (
    <li key={href}>
      <Link to={href} aria-current={here === href ? "page" : undefined} style={{ "--key": glyphColor(glyph) } as React.CSSProperties} className="side-item flex h-[46px] items-center gap-3.5 rounded-[14px] px-2">
        <Glyph name={glyph} className="side-icon size-[34px] rounded-[11px]" /><span className="side-label whitespace-nowrap">{label}</span>
      </Link>
    </li>
  );
  return (
    <>
      <ul>{item("/", "Home", "home")}{item("/#latest", "Latest Games", "latest")}{item("/#most-played", "Most Played", "most")}{item("/search", "All Games", "all")}{!GUEST_MODE && item("/library", "My Library", "library")}</ul>
      <div className="side-group my-1.5"><h2 className="side-title side-label px-2">Categories</h2></div>
      <ul>{CATEGORIES.map(({ id, name }) => item(`/category/${id}`, name, id))}</ul>
      <ul className="mt-2 border-t border-white/10 pt-2">{item("/developers", GUEST_MODE ? "About this launch" : "For Developers", "developers")}</ul>
    </>
  );
}

/** Pictures only. The names slide out when the mouse or the keyboard gets there. */
export const Side = () => (
  <aside className="side fixed top-22 bottom-3 left-3 z-40 hidden overflow-hidden rounded-[22px] lg:block">
    <nav aria-label="Browse" className="scroll-row h-full overflow-x-hidden overflow-y-auto p-2.5"><Items /></nav>
  </aside>
);

/** The same list on small screens, sliding in over the page. */
export function Drawer({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const { key } = useLocation();
  useEffect(() => { dialog.current?.close(); }, [key, dialog]);
  return (
    <dialog ref={dialog} aria-label="Menu" className="drawer fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(300px,84vw)] overflow-y-auto bg-[#131722] px-3 pb-6 text-text"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="flex h-18 items-center justify-between pl-2"><Wordmark /><button type="button" aria-label="Close the menu" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center rounded-xl hover:bg-white/12"><X size={22} aria-hidden /></button></div>
      <nav aria-label="Menu"><Items /></nav>
    </dialog>
  );
}
