import { existsSync } from "node:fs";
import { AuthForm } from "@hiii/ui/auth";
import { Welcome } from "@hiii/ui/form";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Sign in" };
export default function SignInPage() {
  return <Welcome picture={existsSync("public/assets/welcome.png") ? "/assets/welcome.png" : null}><Suspense><AuthForm privacyUrl={`${process.env.SITE_ORIGIN ?? "http://localhost:3000"}/privacy`} /></Suspense></Welcome>;
}
