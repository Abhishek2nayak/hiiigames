import { AccountSettings } from "@hiii/ui/account";
import { useMe } from "@hiii/ui/desk";
import { Private } from "@/components/head";

export default function AccountPage() {
  return <><Private title="Account" /><h1 className="poster studio-title mb-8">Account</h1><AccountSettings user={useMe()} /></>;
}
