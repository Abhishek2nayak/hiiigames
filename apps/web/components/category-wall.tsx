import { Link } from "react-router";
import { CATEGORIES } from "@/lib/categories";
import { tint } from "@/lib/tint";
import { Picture } from "./picture";

export const CategoryWall = () => (
  <ul className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
    {CATEGORIES.map(({ id, name, toy, color }) => (
      <li key={id} className="reveal">
        <Link to={`/category/${id}`} prefetch="intent" style={tint(color)} className="kind relative block h-36 sm:h-48">
          <span className="frame block size-full"><span className="frame-in kind-in relative block size-full">
            <span className="poster absolute bottom-4 left-4 text-3xl text-white sm:bottom-5 sm:left-6 sm:text-[40px]">{name}</span>
          </span></span>
          <Picture name={`cat-${id}`} toy={toy} className="kind-picture pointer-events-none absolute -top-3 right-1 size-26 sm:-top-5 sm:right-3 sm:size-40" />
        </Link>
      </li>
    ))}
  </ul>
);
