import { Head } from "@/components/head";
import { Prose } from "@/components/prose";
import { useSite } from "@/lib/site";

export default function PrivacyPage() {
  const { turnstile } = useSite();
  return (
    <Prose title="What we store" color="#5fe0b7">
      <Head title="Privacy" path="/privacy" />
      <h2>When you play without an account</h2>
      <p>Your browser keeps your saves and the list of games you played. We record that a game was played, for how long, how fast it opened, and whether it was on a touch screen. That record has no name, address or identifier of you in it.</p>
      <p>We also count visits: how many there are each day, from which country, and how many on a touch screen. Your browser remembers when you were last here, so the same visit is not counted twice, and for five minutes who is signed in, so pages open faster. We only keep the totals.</p>
      <h2>When you create an account</h2>
      <ul>
        <li>Your name and email address. You sign in with a code we email you, or with Google. Only our own team has passwords, and we store those in a form nobody can read</li>
        <li>That you confirmed you are an adult, but not your year of birth</li>
        <li>Your saves, favourites, ratings and the games you played</li>
        <li>The address and browser of each signed-in session, to keep your account safe</li>
      </ul>
      {turnstile && <p>The sign-in form has a check from Cloudflare that keeps bots out. For that, Cloudflare sees your internet address and details about your browser.</p>}
      <h2>When you send a copyright claim</h2>
      <p>We keep your name, your email address and what you wrote, together with our decision. The developer of the game sees your name and what you wrote, but not your email address.</p>
      <h2>What games can see</h2>
      <p>A game runs separately from this site. It cannot see your name, email or account, and it cannot send information to other websites.</p>
      <h2>Cookies and ads</h2>
      <p>We use cookies only to keep you signed in. There are no ads and no trackers from other companies.</p>
      <h2>Emails</h2>
      <p>We only write about your account and, for developers, about your games: sign-in codes, and what happens with a check or a review. No newsletters.</p>
      <h2>Deleting your data</h2>
      <p>Delete your account from the account page. Your profile, saves, favourites and ratings are removed right away.</p>
    </Prose>
  );
}
