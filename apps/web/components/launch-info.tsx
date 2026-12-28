import { Link, useLocation, useSearchParams } from "react-router";
import { ClaimFields } from "./claim-form";
import { Head } from "./head";
import { MailForm } from "./mail-form";
import { Prose } from "./prose";
import { useSite } from "@/lib/site";

/** Only included in the standalone deployment, in place of backend-dependent forms. */
export default function LaunchInfo() {
  const path = useLocation().pathname;
  const { site, contact, turnstile } = useSite();
  const game = useSearchParams()[0].get("game") ?? "";
  const privacy = path === "/privacy";
  const copyright = path === "/copyright";
  const title = privacy ? "Your privacy" : copyright ? "Copyright" : path === "/developers" ? "Welcome to hiiigames" : "Play without an account";
  return <Prose title={title} color="#5fe0b7">
    <Head title={title} path={path} />
    {privacy ? <>
      <p>Your browser keeps your recently played games and, for games that support it, your progress. Clearing this site's or a game's browser storage removes that data.</p>
      <p>This launch has no accounts, cloud saves, ratings, ads, or developer uploads. We do not collect play statistics or use third-party advertising trackers.</p>
      {turnstile && <p>When you send us a form, your name, email address and what you wrote reach us as an email in our Gmail mailbox. We use them to answer you. This site does not store them. The form has a check from Cloudflare that keeps bots out, and for that Cloudflare sees your internet address and details about your browser.</p>}
      <p>Cloudflare hosts the website and game files and processes connection information, including IP addresses, to deliver and protect the service. Games run on separate origins and cannot read this site's storage.</p>
      <p>To remove local progress, clear this website's and the game's site data in your browser settings.</p>
    </> : copyright ? <>
      <p>This launch features games published by hiiigames. If you believe a game uses your work without permission, {turnstile ? "tell us here. A person compares the game with what you send, and writes to you with the result." : "include its URL, a description of your work and evidence of ownership when you contact us."}</p>
      {turnstile ? <MailForm form="takedowns" button="Send the claim"><ClaimFields game={/^[a-z0-9-]+$/.test(game) ? `${site}/game/${game}` : ""} /></MailForm> : contact ? <p><a href={`mailto:${contact}`} className="underline">Contact hiiigames</a></p> : <p>An online claims form is not available in this launch.</p>}
    </> : <>
      <p>Eight browser games, ready to play. No download or sign-up needed.</p>
      <p>Accounts, cloud saves and the developer Studio are not available in this first launch. Supported game saves stay in the browser and device where you played.</p>
    </>}
    {!(copyright && turnstile) && <Link to="/search" className="btn btn-primary mt-6">Browse all games</Link>}
  </Prose>;
}
