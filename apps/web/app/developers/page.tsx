import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Publish your browser game", description: "Upload a ZIP, test it on your phone, and get a review from a person. Non-exclusive, and the rights stay yours." };

const studio = process.env.STUDIO_ORIGIN ?? "http://localhost:3001";
const steps = [
  ["Upload a ZIP", "Up to 100 MB, with index.html at the top. Unity, Godot, Phaser, Construct, GameMaker and plain JavaScript exports all work."],
  ["Fix what the check finds", "In moments you learn if a file is missing, a type is not allowed, or your code calls a website that will be blocked."],
  ["Play the private preview", "Open it in the Studio on any device you sign in on. Players cannot see it yet."],
  ["Send it for review", "A person plays it. If it is not ready you get the reason in writing, and you can send it again."],
  ["Go live", "Updates follow the same path. If one goes wrong, put the previous version back yourself."],
];
const Promise_ = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="border-t border-line pt-4"><h3 className="text-xl">{title}</h3><p className="mt-1 text-soft">{children}</p></div>
);

export default function DevelopersPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <section className="pt-14 pb-16 sm:pt-20">
        <h1 className="max-w-3xl text-[40px] leading-[1.05] sm:text-[60px]">Put your browser game on our street</h1>
        <p className="mt-5 max-w-xl text-lg leading-7 text-soft">Non-exclusive, so you can publish it anywhere else too. You keep the rights and can take it down whenever you like.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={studio} className="btn btn-primary btn-large">Open the Studio</a>
          <a href="#sdk" className="btn btn-large">Read the SDK</a>
        </div>
      </section>
      <section>
        <h2 className="text-3xl">From ZIP to live</h2>
        <ol className="mt-6">
          {steps.map(([title, text], i) => (
            <li key={title} className="grid gap-x-6 gap-y-1 border-t border-line py-5 sm:grid-cols-[2rem_14rem_1fr]">
              <span className="font-display text-xl text-sun tabular-nums">{i + 1}</span><h3 className="text-xl">{title}</h3><p className="text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="mt-16">
        <h2 className="mb-6 text-3xl">What you can count on</h2>
        <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <Promise_ title="Your game stays yours">You give us permission to show it, nothing more. Taking it down is a button, not an email.</Promise_>
          <Promise_ title="Nobody embeds it elsewhere">Your game only loads inside hiiigames, so other sites cannot put our copy in their pages.</Promise_>
          <Promise_ title="Plain numbers">Plays per day, how many players got past loading, and how long they stayed.</Promise_>
          <Promise_ title="No earnings yet">Ads are not running, so games do not earn money here today. We will publish the terms before that changes.</Promise_>
        </div>
      </section>
      <section id="sdk" className="mt-16">
        <h2 className="text-3xl">The SDK</h2>
        <p className="mt-2 max-w-prose text-soft">Add one script tag. We serve the file, so there is nothing to put in your ZIP. Opened on your own computer without it, guard your calls with <code className="font-mono text-[13px] text-text">window.Hiii</code>.</p>
        <pre className="mt-5 overflow-x-auto rounded-xl border border-line bg-card p-5 font-mono text-[13px] leading-6 text-soft"><code>{`<script src="/_hiii/sdk/v1.js"></script>

await Hiii.init();                      // your game has loaded
Hiii.gameplayStart();                   // the player is playing
Hiii.gameplayStop();                    // menu, pause or game over

await Hiii.storage.set("level", 7);     // any JSON, 200 KB in total
await Hiii.storage.get("level");        // null when nothing is saved

await Hiii.ads.interstitial();          // between levels
const { rewarded } = await Hiii.ads.rewarded();`}</code></pre>
        <ul className="mt-5 max-w-prose list-disc space-y-2 pl-5 text-soft">
          <li>Saves stay on the device for guests and move to the account of players who sign in.</li>
          <li>Ad calls always answer. Until ads run, they answer that none was shown.</li>
          <li>Requests to other websites are blocked, so put every file in the ZIP. Use relative paths.</li>
          <li>Engine builds that need browser threads do not work yet. Export without threads.</li>
        </ul>
        <p className="mt-6"><Link href="/rules" className="underline underline-offset-4">Read the content rules</Link></p>
      </section>
    </div>
  );
}
