import { Link } from "react-router";
import { Head } from "@/components/head";
import { Prose } from "@/components/prose";

export default function RulesPage() {
  return (
    <Prose title="Content rules" color="#ffd23f">
      <Head title="Content rules" path="/rules" />
      <p>Children play here too, often without an account. Every game has to be fine for them.</p>
      <h2>Not allowed</h2>
      <ul>
        <li>Betting, casino games, cash prizes or anything where players put in money</li>
        <li>Sexual content, realistic gore, or hate against any group</li>
        <li>Art, music, code, names or characters you do not have the rights to</li>
        <li>Asking players for personal information, or trying to track them</li>
        <li>Your own ads, crypto mining, or links that take players somewhere else</li>
        <li>Code that hides what it does from a reviewer</li>
      </ul>
      <h2>Needed</h2>
      <ul>
        <li>The game starts, works and can be played to some end or goal</li>
        <li>The cover and description show the real game</li>
        <li>If you mark it as working on phones, touch controls work</li>
      </ul>
      <h2>If something is wrong</h2>
      <p>Use the flag under any game to report it. A person looks at every report. We can switch a game off at once while we check, and the developer sees that in the Studio.</p>
      <p>Does a game use your own work without permission? Send a <Link to="/copyright" className="font-semibold text-text underline underline-offset-4">copyright claim</Link>.</p>
    </Prose>
  );
}
