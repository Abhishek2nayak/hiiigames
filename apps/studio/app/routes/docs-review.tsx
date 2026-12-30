import { Link } from "react-router";
import { C, Doc } from "@/components/docs";
import { useSettings } from "@/lib/settings";

export default function ReviewPage() {
  const { siteOrigin } = useSettings();
  return (
    <Doc id="review">
      <p>A person plays every game before it goes online. Your first version is reviewed together with its store page, and so is each update.</p>
      <h2>What you need first</h2>
      <ul>
        <li>A version that passed the check</li>
        <li>A title, one line, a description, the controls and a cover that shows the real game</li>
        <li><Link to="/account">Two-step sign-in</Link>, so that nobody else can publish in your name</li>
      </ul>
      <h2>What the reviewer looks for</h2>
      <ul>
        <li>It starts, it is clear what to do, and it can be played to an end or a goal.</li>
        <li>It keeps to the <a href={`${siteOrigin}/rules`}>content rules</a>.</li>
        <li>The store page and the game show the same thing.</li>
        <li>If you say it works on phones, it can be played with touch alone.</li>
        <li>You made it, or you have the rights to it. A copy of a well-known game with its name or characters is not accepted.</li>
      </ul>
      <h2>The answer</h2>
      <p>You get an email, and the text is in the Studio as well.</p>
      <ul>
        <li><strong>Approved:</strong> it is live at once.</li>
        <li><strong>Changes needed:</strong> the reviewer wrote what to change. Upload a new version and send it again, as often as you need.</li>
        <li><strong>Rejected:</strong> this game does not fit here. The reason is always given.</li>
      </ul>
      <h2>Updates</h2>
      <p>The version that is live stays online while a new one is in review. If an update goes wrong, choose an earlier approved version under <strong>Versions</strong> and it is back right away, without a review.</p>
      <p>Did only the text or the cover change? Save the store page and press <strong>Send only the store page</strong>. No new ZIP is needed.</p>
      <p>We delete the files of versions you do not use any more after 30 days, except for the one that is live.</p>
      <h2>Taking a game down</h2>
      <p>Press <strong>Take down</strong> on the page of your game. Players cannot open it from then on, and you can put it back yourself. We only switch a game off when it breaks the rules or somebody proves that it uses their work, and then <C>Suspended</C> shows up in the Studio together with an email.</p>
    </Doc>
  );
}
