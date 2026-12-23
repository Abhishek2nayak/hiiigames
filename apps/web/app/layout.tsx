import type { Metadata, Viewport } from "next";
import { Baloo_2, Mukta } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Trio } from "@/components/trio";
import "./globals.css";

// Both families include Devanagari, for the Hindi version of the site.
const baloo = Baloo_2({ subsets: ["latin"], weight: ["700"], variable: "--font-baloo" });
const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-mukta" });

export const metadata: Metadata = {
  title: { default: "hiiigames: play in your browser", template: "%s | hiiigames" },
  description: "Free browser games. No download and no login.",
};
export const viewport: Viewport = { themeColor: "#f2f4f8" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${mukta.variable}`}>
      <body>
        <header className="mx-auto flex max-w-6xl items-center px-4 py-4 sm:px-6">
          <Link href="/" aria-label="hiiigames home" className="flex items-end font-display text-3xl leading-none font-bold">
            h<Trio className="mx-0.5 mb-[5px] h-[25px]" />
            <span className="ml-0.5">games</span>
          </Link>
        </header>
        <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
