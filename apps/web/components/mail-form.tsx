import { ApiError, api } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { useAction } from "@hiii/ui/hooks";
import { PersonCheck } from "@hiii/ui/person-check";
import { type ReactNode, useState } from "react";
import { useSite } from "@/lib/site";

/** A form of the standalone site. It reaches us as an email, see deploy/cloudflare/forms.ts. */
export function MailForm({ form, button, children }: { form: "contact" | "takedowns"; button: string; children: ReactNode }) {
  const { turnstile } = useSite();
  const { busy, error, run } = useAction();
  const [person, setPerson] = useState("");
  const [tries, setTries] = useState(0);
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status" className="mt-6 rounded-control bg-[#e3f8d0] px-4 py-3 font-medium text-text">Thank you, it arrived. We write back to the email address you gave.</p>;
  return (
    <form className="mt-6 space-y-5 text-base leading-normal text-text" onSubmit={(event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(event.currentTarget));
      void run(async () => {
        if (!person) throw new ApiError(0, "unchecked", "Wait until the check above says you are a person, then try again");
        try {
          await api(`/v1/${form}`, { body, headers: { "x-captcha-response": person } });
        } catch (cause) {
          // An answer to the check works once.
          setTries((n) => n + 1);
          throw cause;
        }
        setSent(true);
      });
    }}>
      {children}
      <PersonCheck key={tries} siteKey={turnstile} action={form} onAnswer={setPerson} />
      <Problem>{error?.message}</Problem>
      <button className="btn btn-primary btn-large" disabled={busy}>{button}</button>
    </form>
  );
}
