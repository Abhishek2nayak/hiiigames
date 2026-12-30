import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import { useSettings } from "@/lib/settings";

export default function SignInPage() {
  const { siteOrigin, turnstile, welcome } = useSettings();
  return <><title>Sign in | hiiigames Team</title><Welcome picture={welcome}><AuthForm passwords invited privacyUrl={`${siteOrigin}/privacy`} turnstile={turnstile} /></Welcome></>;
}
