import { AccountSettings } from "@hiii/ui/account";
import { useMe } from "@hiii/ui/desk";

export default function AccountPage() {
  return <><title>Account | hiiigames Team</title><h1 className="poster studio-title mb-8">Account</h1><AccountSettings user={useMe()} /></>;
}
