"use client";

import { AccountSettings } from "@hiii/ui/account";
import { useUser } from "@hiii/ui/hooks";
import Link from "next/link";

export default function AccountPage() {
  const user = useUser();
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6">
      <h1 className="mb-6 text-4xl leading-tight">Account</h1>
      {user && <AccountSettings user={user} />}
      {user === null && <Link href="/signin?next=/account" className="btn btn-primary">Sign in</Link>}
    </div>
  );
}
