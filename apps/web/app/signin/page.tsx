import { AuthForm } from "@hiii/ui/auth";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default function SignInPage() {
  return <div className="px-4"><Suspense><AuthForm privacyUrl="/privacy" /></Suspense></div>;
}
