"use client";

import { AccountSettings } from "@hiii/ui/account";
import { useMe } from "@/components/shell";

export default function AccountPage() {
  return <><h1 className="mb-6 text-2xl leading-8">Account</h1><AccountSettings user={useMe()} /></>;
}
