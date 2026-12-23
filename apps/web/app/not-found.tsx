import Link from "next/link";
import { Trio } from "@/components/art";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-4 py-20 text-center">
      <svg viewBox="-110 -170 220 170" className="h-44" aria-hidden="true"><Trio lifts={[0, 44, 0]} /></svg>
      <h1 className="mt-8 text-4xl">This page isn't here</h1>
      <p className="mt-2 text-soft">The link may be old, or the game was removed.</p>
      <Link href="/" className="btn btn-primary mt-6">See all games</Link>
    </div>
  );
}
