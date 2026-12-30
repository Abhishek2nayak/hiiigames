import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import { Pals } from "@hiii/ui/toys";
import { Private } from "@/components/head";
import { useSettings } from "@/lib/settings";

const STEPS = [["Make an account", "With your email. A password is not needed"], ["Drop in your ZIP", "We check it, then you play it here in private"], ["Send it for review", "A person plays it and tells you the answer"]] as const;

export default function SignInPage() {
  const { siteOrigin, google, turnstile, pictures: { welcome = null } } = useSettings();
  return (
    <div className="beside-form mx-auto grid max-w-[1240px] items-center gap-x-20 lg:min-h-[calc(100svh-7rem)] lg:grid-cols-[1.15fr_1fr]">
      <Private title="Sign in" />
      <section aria-label="How it works" className="max-lg:hidden">
        <p className="poster text-[clamp(64px,6.6vw,104px)]">Your game.<br /><span className="text-sun">Out there.</span></p>
        <div className="mt-10 flex items-end gap-6">
          <ol className="min-w-0 flex-1 space-y-5">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="enter flex items-center gap-4" style={{ "--i": i + 2 } as React.CSSProperties}>
                <span aria-hidden className="poster play-key grid h-13 w-15 shrink-0 place-items-center text-3xl">{i + 1}</span>
                <span><span className="block text-lg font-bold">{name}</span><span className="text-soft">{text}</span></span>
              </li>
            ))}
          </ol>
          {welcome ? <img src={welcome} alt="" className="w-60 shrink-0 max-xl:hidden" /> : <Pals className="w-60 shrink-0 max-xl:hidden" />}
        </div>
      </section>
      <Welcome picture={welcome}><AuthForm passwords home="/games" privacyUrl={`${siteOrigin}/privacy`} google={google} turnstile={turnstile} /></Welcome>
    </div>
  );
}
