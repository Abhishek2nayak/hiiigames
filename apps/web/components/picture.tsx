import { Toy, type ToyName } from "@hiii/ui/toys";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site";

/** The finished picture with this name, or its drawn stand-in while there is none. */
export function Picture({ name, toy, children, className = "", first = false }: { name: string; toy?: ToyName; children?: ReactNode; className?: string; first?: boolean }) {
  const source = useSite().pictures[name];
  if (source) return <img src={source} alt="" className={`block object-contain ${className}`} decoding="async" {...(first ? { fetchPriority: "high" } : { loading: "lazy" })} />;
  return toy ? <Toy name={toy} className={className} /> : children;
}
