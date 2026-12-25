import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import { Head } from "@/components/head";
import { useSite } from "@/lib/site";

export default function SignInPage() {
  const { google, turnstile, pictures } = useSite();
  return <div className="px-4"><Head title="Sign in" hidden /><Welcome picture={pictures.welcome ?? null}><AuthForm privacyUrl="/privacy" google={google} turnstile={turnstile} /></Welcome></div>;
}
