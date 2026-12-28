import { AccountSettings } from "@hiii/ui/account";
import { useMe } from "@/components/shell";

export default function AccountPage() {
  return <><title>Account | hiiigames Studio</title><h1 className="poster studio-title mb-8">Account</h1><AccountSettings user={useMe()} /></>;
}
