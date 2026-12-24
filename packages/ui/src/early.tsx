import { useEffect } from "react";

type Early = { ready: boolean; button: HTMLElement | null };
declare global { interface Window { hiiiEarly?: Early } }

/** Runs before anything else on the page, so it is plain text and not part of the bundle. */
const SCRIPT = `(function(){
var early=window.hiiiEarly={ready:false,button:null};
addEventListener("click",function(e){if(!early.ready)early.button=e.target.closest&&e.target.closest("button")},true);
addEventListener("submit",function(e){if(!early.ready&&!e.target.getAttribute("action"))e.preventDefault()},true);
})()`;

/**
 * A page shows before its script has loaded. On a slow phone, people press buttons in that gap.
 * Those presses are kept and carried out once the page works. It also stops the browser from sending
 * a form by itself, which would put a password into the address.
 */
export function EarlyPresses() {
  useEffect(() => {
    const early = window.hiiiEarly;
    if (!early || early.ready) return;
    early.ready = true;
    // While a click is still under way, React delivers that one itself.
    if (window.event?.type !== "click" && early.button?.isConnected) early.button.click();
    early.button = null;
  }, []);
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
