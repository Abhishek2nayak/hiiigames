import type { ReactNode } from "react";
import { Band } from "./band";

export function Prose({ title, color, children }: { title: string; color: string; children: ReactNode }) {
  return (
    <>
      <Band title={title} color={color} />
      <article className="panel mx-auto mt-6 max-w-3xl text-lg leading-8 text-soft max-sm:mx-3 sm:p-10 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-2xl [&_h2]:text-text [&_h2:first-child]:mt-0 [&_li]:mt-1 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">{children}</article>
    </>
  );
}
