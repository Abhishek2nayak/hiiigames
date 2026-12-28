import { Field } from "@hiii/ui/form";
import { Link } from "react-router";
import { Head } from "@/components/head";
import { MailForm } from "@/components/mail-form";
import { Prose } from "@/components/prose";
import { TURNSTILE } from "@/lib/env.server";

/** Without the bot check the form is off. */
export function loader() {
  if (!TURNSTILE) throw new Response(null, { status: 404 });
  return null;
}

export default function ContactPage() {
  return (
    <Prose title="Say hello" color="#ffd23f">
      <Head title="Contact" path="/contact" description="Found a bug in a game, or have an idea for us? Write to the people behind hiiigames." />
      <p>Found a bug, or have an idea? Tell us which game it is about, and what kind of phone or computer you play on.</p>
      <p>Does a game use your own work without permission? Send a <Link to="/copyright" className="font-semibold text-text underline underline-offset-4">copyright claim</Link> instead.</p>
      <MailForm form="contact" button="Send message">
        <Field label="Name" name="name" autoComplete="name" minLength={2} maxLength={100} required />
        <Field label="Email" name="email" type="email" autoComplete="email" maxLength={200} required hint="Only used to write back to you" />
        <label className="block">
          <span className="font-semibold">Message</span>
          <textarea name="message" rows={6} minLength={10} maxLength={3000} required className="field mt-1.5" />
        </label>
      </MailForm>
    </Prose>
  );
}
