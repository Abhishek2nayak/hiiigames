import { useEffect, useRef, useState } from "react";

type Turnstile = {
  render(where: HTMLElement, options: Record<string, unknown>): string | undefined;
  remove(id: string): void;
};
declare global { interface Window { turnstile?: Turnstile } }

let loading: Promise<Turnstile> | null = null;
const load = () => (loading ??= new Promise<Turnstile>((resolve, reject) => {
  const script = document.createElement("script");
  const failed = () => { loading = null; script.remove(); reject(new Error("The check did not load")); };
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.onload = () => (window.turnstile ? resolve(window.turnstile) : failed());
  script.onerror = failed;
  document.head.append(script);
}));

/** Cloudflare's check that a person is filling in the form. An answer works once, so give it a new `key` after every try. */
export function PersonCheck({ siteKey, action, onAnswer }: { siteKey: string; action: string; onAnswer: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    let id: string | undefined;
    let gone = false;
    onAnswer("");
    load().then((turnstile) => {
      if (gone || !box.current) return;
      id = turnstile.render(box.current, {
        sitekey: siteKey, action, size: "flexible", theme: "light", "response-field": false,
        callback: (token: string) => { setBroken(false); onAnswer(token); },
        "expired-callback": () => onAnswer(""),
        // Cloudflare keeps trying by itself after this.
        "error-callback": () => { onAnswer(""); setBroken(true); return true; },
      });
    }, () => !gone && setBroken(true));
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, action, onAnswer]);
  return (
    <div>
      <div ref={box} className="min-h-[65px]" />
      {broken && <p role="alert" className="mt-1 text-sm text-bad">The check that you are a person did not load. Turn off your ad blocker for this page, or try another browser.</p>}
    </div>
  );
}
