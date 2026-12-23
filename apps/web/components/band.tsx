import type { ReactNode } from "react";

/** The coloured top of a page, with turning rays and one large picture. */
export function Band({ title, note, color, art, children }: { title: string; note?: ReactNode; color: string; art?: ReactNode; children?: ReactNode }) {
  return (
    <section className="rays -mt-[76px] pt-[76px]" style={{ backgroundColor: color, "--rays-y": "80%" } as React.CSSProperties}>
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-8 sm:px-6 sm:py-10">
        <div className="min-w-0">
          <h1 className="sticker pop-in text-[40px] leading-[1.06] break-words sm:text-6xl">{title}</h1>
          {note && <p className="mt-3 max-w-prose text-lg font-medium">{note}</p>}
          {children}
        </div>
        {art && <div className="pop-in shrink-0">{art}</div>}
      </div>
    </section>
  );
}
