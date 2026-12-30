import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { DOCS, type DocId } from "@/lib/docs";
import { Head } from "./head";

/** One page of the documentation. */
export function Doc({ id, children }: { id: DocId; children: ReactNode }) {
  const at = DOCS.findIndex(([d]) => d === id);
  const [, title, about] = DOCS[at]!;
  const next = DOCS[at + 1];
  return (
    <article className="docs min-w-0">
      <Head title={`${title} | hiiigames Studio docs`} path={`/docs/${id}`} description={about} />
      <h1 className="poster text-[clamp(44px,6vw,76px)]">{title}</h1>
      <p className="mt-4 text-xl leading-8 text-soft">{about}.</p>
      {children}
      {next && <Link to={`/docs/${next[0]}`} className="panel mt-14 block transition-colors hover:bg-raised"><span className="text-sm text-muted">Next</span><span className="block font-display text-2xl">{next[1]}</span><span className="text-soft">{next[2]}</span></Link>}
    </article>
  );
}
export const Note = ({ children }: { children: ReactNode }) => <p className="mt-6 flex gap-3 rounded-[16px] bg-sky/12 px-4 py-3.5 shadow-[inset_0_0_0_1px_rgb(18_181_229/0.4)]"><Info size={20} aria-hidden className="mt-0.5 shrink-0 text-sky" /><span className="min-w-0">{children}</span></p>;
export const C = ({ children }: { children: ReactNode }) => <code className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[0.88em] break-words">{children}</code>;
