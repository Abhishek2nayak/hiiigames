import { ResetPassword } from "@hiii/ui/auth";
import { Head } from "@/components/head";

export default function ResetPage() {
  // The address holds a secret, so it is never passed on to another page.
  return <div className="px-4"><Head title="New password" hidden /><meta name="referrer" content="no-referrer" /><ResetPassword /></div>;
}
