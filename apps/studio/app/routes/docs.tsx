import { Link, Outlet, useLocation } from "react-router";
import { DOCS } from "@/lib/docs";

export default function DocsLayout() {
  const path = useLocation().pathname;
  return (
    <div className="mx-auto grid max-w-[1320px] items-start gap-x-14 px-4 pt-6 sm:px-8 lg:grid-cols-[230px_minmax(0,800px)] lg:pt-10">
      <nav aria-label="Docs" className="scroll-row z-20 mb-8 flex gap-1 bg-page/85 py-2 lg:sticky lg:top-24 lg:flex-col lg:bg-transparent">
        {DOCS.map(([id, title]) => {
          const active = path === `/docs/${id}` || (id === "start" && path === "/docs");
          return <Link key={id} to={`/docs/${id}`} aria-current={active ? "page" : undefined} className={`flex h-11 shrink-0 items-center rounded-[13px] px-4 font-semibold transition-colors ${active ? "bg-sun text-ink" : "text-soft hover:bg-white/10 hover:text-white"}`}>{title}</Link>;
        })}
      </nav>
      <Outlet />
    </div>
  );
}
