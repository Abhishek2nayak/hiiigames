import type { Metadata } from "next";
import Link from "next/link";
import { Band } from "@/components/band";
import { Picture } from "@/components/picture";

export const metadata: Metadata = { title: "Publish your browser game", description: "Upload a ZIP, test it on your phone, and get a review from a person. Non-exclusive, and the rights stay yours." };

const studio = process.env.STUDIO_ORIGIN ?? "http://localhost:3001";
const steps = [
  ["Name it and drop in the ZIP", "Up to 100 MB, with index.html at the top. Unity, Godot, Phaser, Construct, GameMaker and plain JavaScript exports all work."],
  ["See what the check says", "In moments you get a list: file types, missing files, scrambled code, other websites. Anything to fix is written in plain words."],
  ["Play the private preview", "It runs in the same safe frame players get. Nobody else can see it yet."],
  ["Send it for review", "A person plays it. You get an email with the result, and if it is not ready, the reason."],
  ["Go live", "Updates follow the same path. If one goes wrong, put the previous version back yourself."],
];
const promises = [
  ["Your game stays yours", "You give us permission to show it, nothing more. Taking it down is a button, not an email."],
  ["Publish anywhere else too", "We never ask for a web exclusive. Put it on other portals, on your own site, or sell it."],
  ["Every no has a reason", "A reviewer cannot turn a game down without writing why. You can fix it and send it again."],
  ["Plain numbers", "Plays per day, how many players got past loading, how fast it opened and how long they stayed."],
  ["Nobody embeds our copy", "Your game only loads inside hiiigames, so other sites cannot put it in their pages."],
  ["No earnings yet", "Ads are not running, so games do not earn money here today. We will publish the terms before that changes."],
];

export default function DevelopersPage() {
  return (
    <>
      <Band title="Put your game in front of players" color="#b4ea3f" art={<Picture name="developers" toy="box" sizes="300px" className="toy-bob size-28 max-sm:hidden sm:size-56 lg:size-72" />}
        note="Upload a ZIP, test it in private, and a person reviews it. Free, non-exclusive, and yours to take down.">
        <div className="mt-6 flex flex-wrap gap-3"><a href={studio} className="btn btn-primary btn-large">Open the Studio</a><a href="#sdk" className="btn btn-large">Read the SDK</a></div>
      </Band>
      <div className="mx-auto max-w-[1240px] px-3 sm:px-6">
        <section className="mt-12">
          <h2 className="text-4xl sm:text-5xl">From ZIP to live</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {steps.map(([title, text], i) => (
              <li key={title} className={`panel rise ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
                <span aria-hidden className="grid size-14 place-items-center rounded-[18px] font-display text-3xl shadow-[inset_0_3px_0_rgb(255_255_255/0.45)]" style={{ backgroundColor: ["#4fd2f5", "#ffd23f", "#ff9dbf", "#8db4ff", "#b4ea3f"][i] }}>{i + 1}</span>
                <h3 className="mt-4 text-2xl">{title}</h3><p className="mt-1.5 text-soft">{text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="mt-16">
          <h2 className="text-4xl sm:text-5xl">What you can count on</h2>
          <dl className="panel mt-6 grid gap-x-12 gap-y-7 sm:grid-cols-2 sm:p-10">
            {promises.map(([title, text]) => <div key={title}><dt className="font-display text-xl">{title}</dt><dd className="mt-1 text-soft">{text}</dd></div>)}
          </dl>
        </section>
        <section id="sdk" className="mt-16 rounded-[36px] bg-ink p-6 text-white sm:p-12">
          <h2 className="text-4xl sm:text-5xl">The SDK</h2>
          <p className="mt-3 max-w-prose text-lg leading-7">Add one script tag. We serve the file, so there is nothing to put in your ZIP. Opened on your own computer without it, guard your calls with <code className="font-mono text-[15px] text-sun">window.Hiii</code>.</p>
          <pre className="mt-6 overflow-x-auto rounded-[20px] bg-black/30 p-5 font-mono text-sm leading-7"><code>{`<script src="/_hiii/sdk/v1.js"></script>

await Hiii.init();                      // your game has loaded
Hiii.gameplayStart();                   // the player is playing
Hiii.gameplayStop();                    // menu, pause or game over

await Hiii.storage.set("level", 7);     // any JSON, 200 KB in total
await Hiii.storage.get("level");        // null when nothing is saved

await Hiii.ads.interstitial();          // between levels
const { rewarded } = await Hiii.ads.rewarded();`}</code></pre>
          <ul className="mt-6 max-w-prose list-disc space-y-2 pl-5">
            <li>Saves stay on the device for guests and move to the account of players who sign in.</li>
            <li>Ad calls always answer. Until ads run, they answer that none was shown.</li>
            <li>Requests to other websites are blocked, so put every file in the ZIP. Use relative paths.</li>
            <li>Engine builds that need browser threads do not work yet. Export without threads.</li>
          </ul>
          <p className="mt-6"><Link href="/rules" className="font-semibold text-sun underline underline-offset-4">Read the content rules</Link></p>
        </section>
      </div>
    </>
  );
}
