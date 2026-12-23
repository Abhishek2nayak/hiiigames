"use client";

import { api } from "@hiii/ui/client";
import { Dices } from "lucide-react";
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
      <Dices size={iconSize} strokeWidth={2.25} aria-hidden className={rolling ? "dice-roll" : ""} />{label}
    </button>
  );
}
