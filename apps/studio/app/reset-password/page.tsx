import { ResetPassword } from "@hiii/ui/auth";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "New password", robots: { index: false }, referrer: "no-referrer" };
export default function ResetPage() {
  return <div className="px-4"><Suspense><ResetPassword /></Suspense></div>;
}
