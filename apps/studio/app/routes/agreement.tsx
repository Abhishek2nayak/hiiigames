import { Head } from "@/components/head";

const parts: [string, string][] = [
  ["Your game stays yours", "You keep every right to your game. You give hiiigames a non-exclusive permission to store it, show it to players on hiiigames, and use its name and images to tell people about it."],
  ["You can leave", "Take a game down at any time in the Studio. Our permission ends when you do, apart from backup copies that are removed on their normal schedule."],
  ["You have the rights", "You made the game, or you have permission for everything in it: code, art, music, names and characters."],
  ["The content rules apply", "Your game follows the content rules on the player site. We can ask for changes, refuse a version, or take a game down when it breaks them or puts players at risk. We tell you why."],
  ["No hidden behaviour", "The game does not collect personal data, run its own ads, or behave differently for a reviewer than for a player."],
  ["No payment today", "hiiigames does not run ads or pay developers at this time. If that changes, separate terms come first and you choose whether to accept them."],
  ["Adults only", "You are at least 18, or an adult who is responsible for you accepts this agreement."],
];

export default function AgreementPage() {
  return (
    <article className="panel mx-auto my-8 max-w-2xl sm:p-10 text-soft">
      <Head title="Developer agreement | hiiigames Studio" path="/agreement" description="What you and hiiigames agree to when you publish a game. Non-exclusive, and the game stays yours." />
      <h1 className="poster text-5xl text-text">Developer agreement</h1>
      <p className="mt-5 rounded-control bg-sun px-4 py-3 font-medium text-ink">Draft. A lawyer has not checked this text yet.</p>
      {parts.map(([title, text]) => <section key={title} className="mt-6"><h2 className="text-xl text-text">{title}</h2><p className="mt-1">{text}</p></section>)}
    </article>
  );
}
