import { Link } from "react-router";
import { CATEGORIES } from "@/lib/categories";
import { Picture } from "./picture";

export function CategoryRow({ active }: { active?: string }) {
  return (
    <nav aria-label="Categories" className="scroll-row -mx-4 px-4 py-1 sm:-mx-8 sm:px-8">
      <ul className="flex gap-2.5">
        {CATEGORIES.map(({ id, name, toy }) => (
          <li key={id} className="shrink-0">
            <Link to={`/category/${id}`} prefetch="intent" aria-current={active === id ? "page" : undefined} className="flex h-13 items-center gap-2.5 rounded-2xl bg-raised pr-5 pl-3 font-semibold transition-colors hover:bg-[#30384b] aria-[current=page]:bg-white aria-[current=page]:text-ink">
              <Picture name={`cat-${id}`} toy={toy} className="size-9" />{name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
