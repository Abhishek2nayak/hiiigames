"use client";

import { useRouter } from "next/navigation";

export function RandomDoor({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  if (!slugs.length) return null;
  return (
    <button type="button" className="btn btn-primary btn-large" onClick={() => router.push(`/game/${slugs[Math.floor(Math.random() * slugs.length)]}`)}>
      Pick one for me
    </button>
  );
}
