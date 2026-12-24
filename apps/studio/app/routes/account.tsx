import { AccountSettings } from "@hiii/ui/account";
import { useMe } from "@/components/shell";

export default function AccountPage() {
  return <><title>Account | hiiigames Studio</title><h1 className="mb-6 text-4xl">Account</h1><AccountSettings user={useMe()} /></>;
}
