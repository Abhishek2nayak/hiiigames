import Link from "next/link";
import { Trio } from "@/components/trio";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <Trio lifts={[0, 40, 0]} className="h-44" />
      <h1 className="mt-8 text-4xl">This page isn't here</h1>
      <p className="mt-2 text-lg text-muted">The link may be old, or the game was removed.</p>
      <Link href="/" className="btn mt-6">See all games</Link>
    </div>
  );
}
