import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import { useSettings } from "@/lib/settings";

export default function SignInPage() {
  const { siteOrigin, google, welcome } = useSettings();
  return <><title>Sign in | hiiigames Studio</title><Welcome picture={welcome}><AuthForm privacyUrl={`${siteOrigin}/privacy`} google={google} /></Welcome></>;
}
