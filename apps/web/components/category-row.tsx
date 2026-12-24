import { Link } from "react-router";
import { CATEGORIES } from "@/lib/categories";
import { Picture } from "./picture";

export function CategoryRow({ active }: { active?: string }) {
  return (
    <nav aria-label="Categories" className="scroll-row -mx-4 px-4 pt-3 pb-3 sm:-mx-6 sm:px-6">
      <ul className="flex gap-3 lg:grid lg:grid-cols-8">
        {CATEGORIES.map(({ id, name, toy, color }, i) => (
          <li key={id} className="pop-in shrink-0" style={{ "--i": i } as React.CSSProperties}>
            <Link to={`/category/${id}`} prefetch="intent" aria-current={active === id ? "page" : undefined} style={{ backgroundColor: color }} className="category-tile flex w-[104px] flex-col items-center rounded-[22px] px-2 pt-2 pb-2.5 aria-[current=page]:outline-4 aria-[current=page]:outline-ink lg:w-auto">
              <Picture name={`cat-${id}`} toy={toy} className="category-toy size-16 lg:size-20" />
              <span className="mt-1 font-display text-[17px] leading-6">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
