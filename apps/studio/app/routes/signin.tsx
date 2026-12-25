import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import { useSettings } from "@/lib/settings";

export default function SignInPage() {
  const { siteOrigin, google, turnstile, welcome } = useSettings();
  return <><title>Sign in | hiiigames Studio</title><Welcome picture={welcome}><AuthForm privacyUrl={`${siteOrigin}/privacy`} google={google} turnstile={turnstile} /></Welcome></>;
}
