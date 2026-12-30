import { Code } from "@/components/code";
import { C, Doc, Note } from "@/components/docs";

export default function TestingPage() {
  return (
    <Doc id="testing">
      <h2>On your own computer</h2>
      <p>Start a small web server in the folder of your build. A double click on <C>index.html</C> is not enough for most engines, because browsers block files from the disk.</p>
      <div className="mt-4"><Code title="in the folder with index.html">{`
npx serve                                  # with Node.js
python -m http.server 8000                 # or with Python
`}</Code></div>
      <p>Our script is missing there, so the browser reports a 404 for it. That is fine as long as your game also works <a href="/docs/sdk#without">without the SDK</a>.</p>
      <h2>In the preview</h2>
      <p>After the check, press <strong>Play preview</strong> next to a version. It runs in the same closed frame that players get. You can:</p>
      <ul>
        <li>Switch between a computer, a phone and a tablet without starting again</li>
        <li>See each SDK call as it happens, and how long loading took</li>
        <li>Choose what an ad answers: no ad, watched to the end, or closed early</li>
        <li>Look at what your game saved, clear it, and start as a new player</li>
      </ul>
      <h2>On a real phone</h2>
      <p>Scan the code next to the preview with your phone. It opens the same version there, without our page around it, so saves stay on the phone and ad calls answer that there is none. The address is long and random, and nobody finds it by accident, but everyone who has it can play.</p>
      <h2>Before you send it</h2>
      <ul>
        <li>Play it once from the start to an end, with sound on.</li>
        <li>Turn the phone while playing. Nothing important may be cut off.</li>
        <li>Press the arrow keys and space: the page around the game may not scroll.</li>
        <li>Switch to another tab and back. The game should pause.</li>
        <li>Look at the calls: <C>init()</C> once, then <C>gameplayStart()</C> and <C>gameplayStop()</C> in turn.</li>
      </ul>
      <Note>Browsers only allow sound after the player has pressed something. Start your music on the first click or tap.</Note>
    </Doc>
  );
}
