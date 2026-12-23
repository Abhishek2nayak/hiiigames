import { AuthForm } from "@hiii/ui/auth";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Sign in" };
export default function SignInPage() {
  return <Suspense><AuthForm privacyUrl={`${process.env.SITE_ORIGIN ?? "http://localhost:3000"}/privacy`} /></Suspense>;
}
