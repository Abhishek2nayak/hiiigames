import type { ReactNode } from "react";

export function Prose({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 pt-12 text-base leading-[26px] text-soft sm:px-6 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:text-text [&_li]:mt-1 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="mb-4 text-4xl leading-tight text-text">{title}</h1>
      {children}
    </article>
  );
}
