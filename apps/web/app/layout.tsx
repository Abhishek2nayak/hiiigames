import type { Metadata, Viewport } from "next";
import { Baloo_2, Mukta } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Header } from "@/components/header";
import "./globals.css";

// Both families include Devanagari, for the Hindi version of the site.
const baloo = Baloo_2({ subsets: ["latin"], weight: ["600"], variable: "--font-baloo" });
const mukta = Mukta({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mukta" });

const studio = process.env.STUDIO_ORIGIN ?? "http://localhost:3001";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_ORIGIN ?? "http://localhost:3000"),
  title: { default: "hiiigames: free games in your browser", template: "%s | hiiigames" },
  description: "Carrom, kites, chai and more. Free games that open in your browser, with no download and no login.",
};
export const viewport: Viewport = { themeColor: "#0f131c" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${baloo.variable} ${mukta.variable}`}>
      <body className="flex min-h-svh flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="mt-20 border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-wrap gap-x-6 gap-y-3 px-4 py-8 text-soft sm:px-6">
            <Link href="/developers" className="hover:text-text">For developers</Link>
            <a href={studio} className="hover:text-text">Developer Studio</a>
            <Link href="/rules" className="hover:text-text">Content rules</Link>
            <Link href="/privacy" className="hover:text-text">Privacy</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
