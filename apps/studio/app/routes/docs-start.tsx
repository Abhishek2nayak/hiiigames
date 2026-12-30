import { Link } from "react-router";
import { Code } from "@/components/code";
import { C, Doc, Note } from "@/components/docs";
import starter from "../../content/starter.html?raw";

export default function StartPage() {
  return (
    <Doc id="start">
      <p>A game for hiiigames is a ZIP with an <C>index.html</C> in it. If it runs in a browser without a server, it runs here. The SDK is optional, but without it saves stay on one device and we cannot tell when your game has loaded.</p>
      <h2>1. Add our script</h2>
      <p>Put this line in the <C>head</C> of your page, before your own scripts. We serve the file, so do not add it to your ZIP.</p>
      <div className="mt-4"><Code title="index.html">{'<script src="/_hiii/sdk/v1.js"></script>'}</Code></div>
      <h2>2. Say what is happening</h2>
      <p>Four calls cover most games.</p>
      <div className="mt-4"><Code title="your game">{`
await Hiii.init();                         // everything has loaded, hide our loading screen
Hiii.gameplayStart();                      // the player is in control
Hiii.gameplayStop();                       // menu, pause or game over
await Hiii.storage.set("best", 120);       // saved, also on the player's other devices
`}</Code></div>
      <h2>3. Make the ZIP</h2>
      <p>Zip the finished build with <C>index.html</C> at the top. One folder around everything is fine as well. The ZIP can be up to 20 MB.</p>
      <h2>4. Upload it</h2>
      <p>In the Studio, choose <Link to="/games/new">New game</Link> and drop in the ZIP. After the check you can play it there, on screens of different sizes, and see every call your game makes.</p>
      <h2>A complete example</h2>
      <p>A small finished game in one file, with menus, saves and both kinds of ads. Use it any way you like. Zip it and it passes every check.</p>
      <div className="mt-4"><Code title="index.html" file="index.html">{starter}</Code></div>
      <Note>Uploads are open to a few invited developers right now. Sign in and send us a link to your game to ask for a place.</Note>
    </Doc>
  );
}
