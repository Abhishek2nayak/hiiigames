import { ApiError, api } from "@hiii/ui/client";
import { Field, Problem } from "@hiii/ui/form";
import { useAction } from "@hiii/ui/hooks";
import { useState } from "react";

export function ClaimFields({ game }: { game: string }) {
  return (
    <>
      <Field label="Address of the game" name="game" defaultValue={game} maxLength={300} required hint="Copy it from the game's page on hiiigames" />
      <label className="block">
        <span className="font-semibold">What was copied, and where can we see the original</span>
        <textarea name="work" rows={6} minLength={20} maxLength={3000} required className="field mt-1.5" />
      </label>
      <Field label="Your name, or the company you speak for" name="name" autoComplete="name" minLength={2} maxLength={100} required />
      <Field label="Email" name="email" type="email" autoComplete="email" maxLength={200} required hint="We write to you here. The developer does not see it" />
      <label className="flex gap-3"><input type="checkbox" name="truthful" required className="mt-1 size-5 shrink-0" /><span>The work is mine, or I may speak for its owner. Nobody gave permission to use it in this game, and what I wrote is true.</span></label>
    </>
  );
}

export function ClaimForm({ game }: { /** Address of the game, when they came from its page. */ game: string }) {
  const { busy, error, run } = useAction();
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) return <p role="status" className="rounded-control bg-[#e3f8d0] px-4 py-3 font-medium text-text">Your claim is in. We sent a note to {sentTo}, and the result goes there too.</p>;
  return (
    <form className="space-y-5 text-base leading-normal text-text" onSubmit={(event) => {
      event.preventDefault();
      const { truthful, ...rest } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
      void run(async () => {
        if (!truthful) throw new ApiError(0, "unticked", "Tick the box to confirm your claim");
        await api("/v1/takedowns", { body: { ...rest, truthful: true } });
        setSentTo(rest.email!);
      });
    }}>
      <ClaimFields game={game} />
      <Problem>{error?.message}</Problem>
      <button className="btn btn-primary btn-large" disabled={busy}>Send the claim</button>
    </form>
  );
}
