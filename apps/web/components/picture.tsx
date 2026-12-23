import { Toy, type ToyName } from "@hiii/ui/toys";
import Image from "next/image";
import type { ReactNode } from "react";
import { asset } from "@/lib/assets";

/** The finished picture with this name, or its drawn stand-in while there is none. */
export function Picture({ name, toy, children, className = "", sizes = "160px", first = false }: { name: string; toy?: ToyName; children?: ReactNode; className?: string; sizes?: string; first?: boolean }) {
  const source = asset(name);
  if (source) return <span className={`relative block ${className}`}><Image src={source} alt="" fill sizes={sizes} preload={first} className="object-contain" /></span>;
  return toy ? <Toy name={toy} className={className} /> : children;
}
