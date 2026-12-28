import { AccountSettings } from "@hiii/ui/account";
import { useUser } from "@hiii/ui/hooks";
import { Link } from "react-router";
import { Head } from "@/components/head";

export default function AccountPage() {
  const user = useUser();
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6">
      <Head title="Account" hidden />
      <h1 className="mb-6 text-3xl sm:text-4xl">Account</h1>
      {user && <AccountSettings user={user} />}
      {user === null && <div className="panel max-w-md"><p className="text-soft">Sign in to keep your saves and favourites on every device.</p><Link to="/signin?next=/account" className="btn btn-primary mt-4">Sign in</Link></div>}
    </div>
  );
}
