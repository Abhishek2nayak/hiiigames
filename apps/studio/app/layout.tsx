import type { Metadata, Viewport } from "next";
import { Baloo_2, Mukta } from "next/font/google";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { adminEnabled } from "@/lib/settings";
import "./globals.css";

const baloo = Baloo_2({ subsets: ["latin"], weight: ["600"], variable: "--font-baloo" });
const mukta = Mukta({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mukta" });

export const metadata: Metadata = { title: { default: "hiiigames Studio", template: "%s | hiiigames Studio" }, robots: { index: false } };
export const viewport: Viewport = { themeColor: "#0f131c" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection(); // Reads the settings when the server runs, not when it is built.
  return (
    <html lang="en" className={`${baloo.variable} ${mukta.variable}`}>
      <body>
        <Shell siteOrigin={process.env.SITE_ORIGIN ?? "http://localhost:3000"} reviews={adminEnabled()}>{children}</Shell>
      </body>
    </html>
  );
}
