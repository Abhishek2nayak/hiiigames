import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import type { Metadata } from "next";
import { Suspense } from "react";
import { asset } from "@/lib/assets";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default function SignInPage() {
  return <div className="px-4"><Welcome picture={asset("welcome")}><Suspense><AuthForm privacyUrl="/privacy" /></Suspense></Welcome></div>;
}
