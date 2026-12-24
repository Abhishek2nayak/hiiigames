import { ResetPassword } from "@hiii/ui/auth";

export default function ResetPage() {
  // The address holds a secret, so it is never passed on to another page.
  return <div className="px-4"><title>New password | hiiigames Studio</title><meta name="referrer" content="no-referrer" /><ResetPassword /></div>;
}
