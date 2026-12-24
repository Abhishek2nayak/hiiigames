"use client";

import { api } from "@hiii/ui/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Game } from "@/lib/types";

/** Opens a game nobody chose. Never the one that is open already. */
export function Surprise({ className, iconSize = 22, label = "Surprise me" }: { className: string; iconSize?: number; label?: string }) {
  const router = useRouter();
  const [rolling, setRolling] = useState(false);
  return (
    <button type="button" className={className} disabled={rolling} onClick={async () => {
      setRolling(true);
      try {
        const { games } = await api<{ games: Game[] }>("/v1/games?limit=60");
        const others = games.filter((g) => !location.pathname.endsWith(`/${g.slug}`));
        const pick = others[Math.floor(Math.random() * others.length)];
        router.push(pick ? `/game/${pick.slug}` : "/search");
      } catch {
        router.push("/search");
      }
      setTimeout(() => setRolling(false), 700);
    }}>
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true" className={rolling ? "ball-roll" : ""}><circle cx="12" cy="12" r="9.8" fill="none" stroke="currentColor" strokeWidth="2.25" /><g fill="currentColor"><circle cx="12.4" cy="7.4" r="1.6" /><circle cx="16.4" cy="9.2" r="1.6" /><circle cx="13" cy="11.8" r="1.6" /></g></svg>{label}
    </button>
  );
}
