import { useSearchParams } from "react-router";
import { ClaimForm } from "@/components/claim-form";
import { Head } from "@/components/head";
import { Prose } from "@/components/prose";
import { useSite } from "@/lib/site";

export default function CopyrightPage() {
  const { site } = useSite();
  const game = useSearchParams()[0].get("game") ?? "";
  return (
    <Prose title="Copyright claims" color="#ff9dbf">
      <Head title="Copyright claims" path="/copyright" description="Does a game on hiiigames use your work without permission? Tell us here and a person looks at it." />
      <p>Developers may only publish what they made themselves or have permission to use. If a game here uses your art, music, code, name or characters without permission, tell us.</p>
      <h2>What happens then</h2>
      <ul>
        <li>A person on our team compares the game with what you send us.</li>
        <li>If your claim holds up, we take the game offline and write to you.</li>
        <li>The developer sees your name and what you wrote, and can answer. If they show that they have the rights, the game can come back.</li>
        <li>When we do not take a game down, we tell you why.</li>
        <li>When a studio keeps copying other people's work, we stop publishing its games.</li>
      </ul>
      <h2>Send a claim</h2>
      <ClaimForm game={/^[a-z0-9-]+$/.test(game) ? `${site}/game/${game}` : ""} />
    </Prose>
  );
}
