import { ToyDefs } from "@hiii/ui/toys";
import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Figtree } from "next/font/google";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { adminEnabled } from "@/lib/settings";
import "./globals.css";

const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-bagel" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = { title: { default: "hiiigames Studio", template: "%s | hiiigames Studio" }, robots: { index: false } };
export const viewport: Viewport = { themeColor: "#dcf6fd" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection(); // Reads the settings when the server runs, not when it is built.
  return (
    <html lang="en" className={`${bagel.variable} ${figtree.variable}`}>
      <body>
        <ToyDefs />
        <Shell siteOrigin={process.env.SITE_ORIGIN ?? "http://localhost:3000"} reviews={adminEnabled()}>{children}</Shell>
      </body>
    </html>
  );
}
