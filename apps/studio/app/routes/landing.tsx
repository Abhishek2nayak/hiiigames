import { Findings } from "@hiii/ui/findings";
import { Status } from "@hiii/ui/status";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { Code } from "@/components/code";
import { Head } from "@/components/head";
import { useSettings } from "@/lib/settings";

const PINS = [["pin-coral", "Checked", "5%", "-14%", "-74deg"], ["pin-sun", "Reviewed", "36.5%", "9%", "-28deg"], ["pin-sky", "Live", "68%", "12%", "70deg"]] as const;

function Lane() {
  const { pictures } = useSettings();
  return (
    <div className="frame" style={{ "--tint": "#ff9d00" } as CSSProperties}><div className="frame-in">
      <div role="img" aria-label="A bowling ball knocks over three pins, called Checked, Reviewed and Live" className="lane">
        <span className="lane-light" /><span className="lane-floor" />
        <span className="lane-word poster">Strike!</span>
        {PINS.map(([name, label, left, fly, spin], i) => {
          const style = { left, "--fly": fly, "--spin": spin, "--hit": `${i === 1 ? 0 : 0.06}s` } as CSSProperties;
          return <span key={name}><span className="lane-pin" style={style}><img src={pictures[name]} alt="" /></span><span className="lane-name poster" style={style}>{label}</span></span>;
        })}
        <span className="lane-ball"><img src={pictures.ball} alt="" /></span>
      </div>
    </div></div>
  );
}

/** One step, with a piece of the real Studio next to it. */
const Step = ({ n, title, text, children }: { n: number; title: string; text: string; children: ReactNode }) => (
  <li className="rise grid items-center gap-x-14 gap-y-6 border-t border-white/10 py-12 lg:grid-cols-[1fr_1.15fr] lg:py-16">
    <div className="grid grid-cols-[auto_1fr] gap-x-6">
      <span aria-hidden className="poster row-span-2 pr-2 text-[clamp(72px,9vw,132px)] text-sun">{n}</span>
      <h3 className="poster self-end text-[clamp(32px,3.6vw,50px)]">{title}</h3>
      <p className="mt-3 text-lg leading-7 text-soft">{text}</p>
    </div>
    <div aria-hidden className="min-w-0 rounded-[24px] bg-[#131624] p-5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),0_30px_60px_-30px_#000] sm:p-7">{children}</div>
  </li>
);

const SCREENS = [[Monitor, "Computer", "aspect-[16/10] w-[58%]"], [Tablet, "Tablet", "aspect-[3/4] w-[21%]"], [Smartphone, "Phone", "aspect-[9/18] w-[12%]"]] as const;
const BARS = [12, 18, 15, 26, 24, 38, 44, 36, 48, 62, 58, 71, 66, 84, 78, 100];
const PROMISES = [
  ["Your game stays yours", "You give us permission to show it, and nothing more. Taking it down is one button."],
  ["Publish it elsewhere too", "We do not ask for exclusivity. Other portals, your own site, a store: all fine."],
  ["Every no has a reason", "A reviewer cannot refuse a game without writing why. Fix it and send it again."],
  ["No earnings yet", "Ads are not running, so games do not earn money here today. The terms come before that changes, and you decide then."],
];

export default function LandingPage() {
  const { siteOrigin, pictures } = useSettings();
  const wide = "mx-auto max-w-[1320px] px-4 sm:px-8";
  return (
    <>
      <Head title="hiiigames Studio: publish your browser game" path="/" description="Upload a ZIP, play it in private, and a person reviews it. Free, non-exclusive, and your game stays yours." />
      <section className={`${wide} grid items-center gap-x-12 gap-y-10 pt-10 pb-20 lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[1.02fr_1fr] lg:pt-0 lg:pb-10`}>
        <div>
          <h1 className="poster text-[clamp(62px,8vw,128px)]">Your game.<br /><span className="text-sun">Out there.</span></h1>
          <p className="mt-6 max-w-xl text-xl leading-8 text-soft">Drop in the ZIP of your browser game. Play it in private, let a person review it, and it is live for everyone on hiiigames.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/games" className="btn btn-primary btn-large">Open Studio</Link><Link to="/docs" className="btn btn-large">Read the docs</Link></div>
          <p className="mt-5 text-muted">Free, non-exclusive. Uploads are open to invited developers for now, and you can ask for a place.</p>
        </div>
        <Lane />
      </section>

      <section aria-labelledby="way" className={wide}>
        <h2 id="way" className="poster max-w-4xl text-[clamp(44px,6vw,88px)]">From ZIP to players</h2>
        <ol className="mt-10">
          <Step n={1} title="Drop in the ZIP" text="Unity, Godot, Phaser, Construct, GameMaker or your own code. The check tells you in plain words what to fix, usually within minutes.">
            <div className="flex items-center gap-3"><span className="text-2xl font-extrabold">Version 1</span><Status value="ready" /></div>
            <Findings list={[{ level: "warning", message: "index.html asks for files that are not in the ZIP: sounds/jump.mp3" }]} />
            <Findings list={[{ level: "pass", message: "Everything is small enough to open on a phone" }, { level: "pass", message: "The hiiigames SDK is connected" }].map((f) => ({ ...f, level: "pass" as const }))} />
          </Step>
          <Step n={2} title="Play it in private" text="On a computer, a tablet and a phone, in the frame that players get. You see each call to the SDK, and you decide what an ad answers.">
            <div className="flex items-end justify-between gap-3">
              {SCREENS.map(([Icon, name, shape]) => <span key={name} className={`${shape} grid min-w-0 place-items-center overflow-hidden rounded-[12px] bg-sky p-1 shadow-[0_0_0_2px_rgb(255_255_255/0.28)] [&>img]:rounded-[9px]`}>{pictures["example-game"] ? <img src={pictures["example-game"]} alt="" className="size-full object-cover" /> : <Icon />}</span>)}
            </div>
            <ul className="mt-5 grid gap-1.5 font-mono text-[13px]"><li><span className="mr-4 text-muted">0.8 s</span>init()</li><li><span className="mr-4 text-muted">2.1 s</span>gameplayStart()</li><li><span className="mr-4 text-muted">9.6 s</span>storage.set()</li></ul>
          </Step>
          <Step n={3} title="A person plays it" text="No robot decides about your game. You get an answer by email, and if something has to change, you read exactly what.">
            <div className="flex items-center gap-3"><span className="text-2xl font-extrabold">Version 2</span><Status value="changes_requested" /></div>
            <p className="mt-3 rounded-[14px] bg-sun/15 px-4 py-3 shadow-[inset_0_0_0_1px_rgb(255_194_26/0.4)]"><span className="block text-sm font-semibold text-sun">From the reviewer</span>Good fun! On a phone the jump button sits under the score. Move it down and it is ready.</p>
          </Step>
          <Step n={4} title="Watch it being played" text="Plays per day, how many people got past loading, how long they stayed and whether they liked it. If an update goes wrong, put the old version back yourself.">
            <p className="text-soft">Example: plays per day</p>
            <div className="mt-4 flex h-40 items-end gap-1.5">{BARS.map((h, i) => <span key={i} className="flex-1 rounded-t-[5px] bg-sun" style={{ height: `${h}%` }} />)}</div>
          </Step>
        </ol>
      </section>

      <section aria-labelledby="sdk" className={`${wide} mt-14`}>
        <div className="frame" style={{ "--tint": "#12b5e5" } as CSSProperties}><div className="frame-in lit grid items-center gap-10 p-6 sm:p-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 id="sdk" className="poster text-[clamp(40px,5vw,72px)]">One line, and it saves</h2>
            <p className="mt-4 text-lg leading-7 text-soft">Add our script and your players keep their progress, on every device they sign in on. No server and no key.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link to="/docs/sdk" className="btn btn-primary">All calls</Link><Link to="/docs/start" className="btn">Get the example game</Link></div>
          </div>
          <Code title="index.html">{`
<script src="/_hiii/sdk/v1.js"></script>
<script>
  await Hiii.init();                 // loaded
  Hiii.gameplayStart();              // playing
  await Hiii.storage.set("level", 7);
</script>
`.replace("<script>\n", '<script type="module">\n')}</Code>
        </div></div>
      </section>

      <section aria-labelledby="deal" className={`${wide} mt-24 grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]`}>
        <div><h2 id="deal" className="poster text-[clamp(44px,5vw,76px)]">The deal, in short</h2><p className="mt-4 text-soft">The <Link to="/agreement" className="font-semibold text-text underline underline-offset-4">developer agreement</Link> says the same in a few more words, and the <a href={`${siteOrigin}/rules`} className="font-semibold text-text underline underline-offset-4">content rules</a> say what fits here.</p>
          {pictures.developers && <img src={pictures.developers} alt="" loading="lazy" className="mt-6 w-64 max-lg:hidden" />}</div>
        <dl className="divide-y divide-white/10">{PROMISES.map(([title, text]) => <div key={title} className="py-6 first:pt-0"><dt className="font-display text-2xl">{title}</dt><dd className="mt-1.5 max-w-xl text-lg leading-7 text-soft">{text}</dd></div>)}</dl>
      </section>

      <section className={`${wide} mt-24 text-center`}>
        <h2 className="poster text-[clamp(52px,8vw,120px)]">Ready to roll?</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/games" className="btn btn-primary btn-large">Open Studio</Link><Link to="/docs/requirements" className="btn btn-large">See the requirements</Link></div>
      </section>
    </>
  );
}
