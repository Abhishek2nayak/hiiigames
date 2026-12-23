"use client";

import { api } from "@hiii/ui/client";
import { useRouter } from "next/navigation";
import { DetailsForm } from "@/components/details-form";

export default function NewGamePage() {
  const router = useRouter();
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-2xl leading-8">New game</h1>
      <DetailsForm action="Create game" onSave={async (body) => {
        const { id } = await api<{ id: string }>("/v1/studio/games", { body });
        router.push(`/games/${id}`);
      }} />
    </div>
  );
}
