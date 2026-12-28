import type { ReactNode } from "react";
import { tint } from "@/lib/tint";

/** The top of a page: its name as a poster, on the page's own colour. */
export function Band({ title, note, color, art, children }: { title: string; note?: ReactNode; color: string; art?: ReactNode; children?: ReactNode }) {
  return (
    <section className="wash -mt-18 lg:-mt-22 pt-18 lg:pt-22" style={tint(color)}>
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 pt-6 pb-10 sm:px-8 sm:pt-8 sm:pb-14">
        <div className="min-w-0">
          <h1 className="poster text-[clamp(52px,8.5vw,120px)] break-words">{title}</h1>
          {note && <p className="mt-4 max-w-xl text-lg leading-7 font-medium">{note}</p>}
          {children}
        </div>
        {art && <div className="shrink-0 drop-shadow-[0_26px_26px_rgb(0_0_0/0.4)]">{art}</div>}
      </div>
    </section>
  );
}
