import type { LucideIcon } from "lucide-react";
import { createContext, type ReactNode, useContext, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Backdrop } from "./backdrop.tsx";
import type { User } from "./client.ts";
import { useUser } from "./hooks.tsx";
import { Wordmark } from "./trio.tsx";

const Me = createContext<User | null>(null);
/** The signed-in person. Only used inside pages that need an account. */
export const useMe = () => useContext(Me)!;

export type DeskLink = { to: string; label: string; icon: LucideIcon; /** Other addresses that belong to it. */ also?: RegExp; /** Opens another website. */ away?: boolean };

export const Brand = ({ name, to = "/" }: { name: string; to?: string }) => (
  <Link to={to} className="flex items-center gap-2.5" aria-label={`hiiigames ${name}`}><Wordmark /><span className="-skew-x-12 bg-sun px-2.5 py-0.5 text-sm font-bold text-ink">{name}</span></Link>
);

/** Stands where the content will be, so that nothing jumps when it arrives. */
export const Waiting = () => (
  <div role="status" aria-label="Loading" className="waiting space-y-5">
    <span className="block h-14 w-2/3 max-w-md" /><span className="block h-40" /><span className="block h-64" />
  </div>
);

/** The frame of our two workplaces: who is signed in, the links on the left, the work on the right. Whoever is not signed in goes to the form first. */
export function Desk({ name, home, links, help = [], refuse, children }: {
  name: string; home: string; links: (user: User) => DeskLink[]; help?: DeskLink[]; /** Shown instead of every page, for people who may not work here. */ refuse?: (user: User, path: string) => ReactNode; children: ReactNode;
}) {
  const user = useUser();
  const { pathname: path, search } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (user === null) navigate(`/signin?next=${encodeURIComponent(path + search)}`, { replace: true });
  }, [user, path, search, navigate]);
  // On a phone the links are one long row, and the current one can be outside of it.
  useEffect(() => {
    // The braces matter: Chrome gives back a promise here, and React would take it for a clean-up.
    void document.querySelector("nav a[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path, user]);

  const row = "flex h-12 shrink-0 items-center gap-2.5 rounded-[15px] px-3 md:gap-3 md:px-4 font-semibold transition-[background-color,transform] duration-200 active:scale-[0.97]";
  const quiet = `${row} text-soft hover:bg-white/10 hover:text-white`;
  const link = ({ to, label, icon: Icon, also, away }: DeskLink) => {
    const inside = <><Icon size={20} strokeWidth={2.25} aria-hidden />{label}</>;
    if (away) return <a key={to} href={to} className={quiet}>{inside}</a>;
    const active = path === to || also?.test(path);
    return <Link key={to} to={to} aria-current={active ? "page" : undefined} className={active ? `${row} bg-sun text-ink` : quiet}>{inside}</Link>;
  };
  return (
    <Me value={user ?? null}>
      <Backdrop />
      <div className="md:grid md:min-h-svh md:grid-cols-[272px_1fr]">
        <aside className="z-20 bg-[#0d0f1a]/85 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] backdrop-blur-2xl max-md:sticky max-md:top-0 max-md:rounded-b-[24px] max-md:px-3 max-md:pt-4 md:sticky md:top-4 md:m-4 md:mr-0 md:flex md:h-[calc(100svh-32px)] md:flex-col md:rounded-[28px] md:p-4">
          <div className="px-2"><Brand name={name} to={home} /></div>
          <nav aria-label={name} className="scroll-row mt-3 flex min-h-12 gap-1 max-md:mb-3 md:mt-6 md:flex-col">{user && links(user).map(link)}</nav>
          {help.length > 0 && <nav aria-label="Help" className="mt-auto flex-col gap-1 max-md:hidden md:flex">{help.map(link)}</nav>}
        </aside>
        <main className="min-w-0 px-3 py-8 sm:px-8"><div className="mx-auto max-w-[1200px]">{user ? (refuse?.(user, path) ?? children) : <Waiting />}</div></main>
      </div>
    </Me>
  );
}

/** Around the sign-in form. */
export const FrontDoor = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="px-4 pt-6 sm:px-8"><Backdrop /><div className="mx-auto flex max-w-[1240px] max-lg:justify-center"><Brand name={name} /></div><main>{children}</main></div>
);
