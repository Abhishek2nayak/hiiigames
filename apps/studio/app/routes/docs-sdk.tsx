import { Code } from "@/components/code";
import { C, Doc, Note } from "@/components/docs";

const CALLS: [name: string, answer: string, text: string][] = [
  ["Hiii.init()", "{ connected }", "Call it once, when everything has loaded and the first screen can be shown. Our loading screen goes away after it. `connected` is false when the game does not run inside hiiigames."],
  ["Hiii.gameplayStart()", "nothing", "The player is in control now. Call it at the start of every round and after a pause."],
  ["Hiii.gameplayStop()", "nothing", "A menu, a pause, or the end of a round. Call it before you ask for an ad."],
  ["Hiii.storage.get(key)", "the value, or null", "Reads something you saved before."],
  ["Hiii.storage.set(key, value)", "true or false", "Saves any JSON value. The answer is false when the browser refuses, for example in private mode."],
  ["Hiii.ads.interstitial()", "{ shown, rewarded }", "An ad between two rounds. Resolves when the ad is over, or at once when there is none."],
  ["Hiii.ads.rewarded()", "{ shown, rewarded }", "An ad the player asked for. Only give the reward when `rewarded` is true."],
];

export default function SdkPage() {
  return (
    <Doc id="sdk">
      <Code title="index.html">{'<script src="/_hiii/sdk/v1.js"></script>'}</Code>
      <p>This makes one global object, <C>Hiii</C>. The address only exists on hiiigames, so a copy on your own disk or on another site has to work without it. See <a href="#without">Without the SDK</a>.</p>
      <h2>All calls</h2>
      <dl className="mt-5 divide-y divide-white/10 rounded-[20px] bg-[#131624] px-5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.09)]">
        {CALLS.map(([name, answer, text]) => (
          <div key={name} className="py-4">
            <dt className="flex flex-wrap items-baseline gap-x-3"><code className="font-mono text-[15px] font-semibold text-sun">{name}</code><span className="text-sm text-muted">answers {answer}</span></dt>
            <dd className="mt-1 text-soft">{text.split("`").map((part, i) => (i % 2 ? <C key={i}>{part}</C> : part))}</dd>
          </div>
        ))}
      </dl>
      <h2>Saves</h2>
      <p>For guests, saves stay in their browser. When a player signs in, they move to the account and follow the player to other devices. Your code is the same in both cases.</p>
      <ul>
        <li>Everything your game saves may be 200 KB of JSON in total. Above that, saves stay on the device and are not copied to the account.</li>
        <li>Save at the end of a round or a level, not in every frame.</li>
        <li>What you write to <C>localStorage</C> yourself stays on that one device.</li>
      </ul>
      <div className="mt-4"><Code title="saves">{`
await Hiii.storage.set("progress", { level: 7, coins: 120 });

const progress = (await Hiii.storage.get("progress")) ?? { level: 1, coins: 0 };
`}</Code></div>
      <h2>Ads</h2>
      <p>hiiigames does not show ads yet, so today both calls answer at once that none was shown. Put them in anyway if you like: your game is ready when that changes, and you can try all answers in the preview.</p>
      <div className="mt-4"><Code title="ads">{`
Hiii.gameplayStop();
await Hiii.ads.interstitial();             // between rounds, never during one
Hiii.gameplayStart();

const { rewarded } = await Hiii.ads.rewarded();
if (rewarded) giveExtraLife();             // the player saw it to the end
`}</Code></div>
      <ul>
        <li>Mute your sound and stop the game while you wait for the answer.</li>
        <li>The game has to go on without an ad. Never make one a condition for playing.</li>
        <li>Your own ad network is not allowed and does not load.</li>
      </ul>
      <h2 id="without">Without the SDK</h2>
      <p>Opened from your disk or on another site, <C>window.Hiii</C> does not exist. A stand-in with the same calls keeps your code simple:</p>
      <div className="mt-4"><Code title="your game">{`
const hiii = window.Hiii ?? {
  init: async () => ({ connected: false }),
  gameplayStart() {}, gameplayStop() {},
  storage: {
    get: async (key) => JSON.parse(localStorage.getItem(key)),
    set: async (key, value) => { localStorage.setItem(key, JSON.stringify(value)); return true; },
  },
  ads: {
    interstitial: async () => ({ shown: false, rewarded: false }),
    rewarded: async () => ({ shown: false, rewarded: false }),
  },
};
`}</Code></div>
      <Note>The version is part of the address. A change that could break games gets a new address, and <C>v1.js</C> stays as it is.</Note>
    </Doc>
  );
}
