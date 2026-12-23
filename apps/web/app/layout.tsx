import { ToyDefs } from "@hiii/ui/toys";
import { Wordmark } from "@hiii/ui/trio";
import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Figtree } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Dock, Header } from "@/components/header";
import { CoverProvider } from "@/components/cover";
import { asset, coverPictures } from "@/lib/assets";
import "./globals.css";

const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-bagel" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

const studio = process.env.STUDIO_ORIGIN ?? "http://localhost:3001";
const contact = process.env.CONTACT_EMAIL;
const share = asset("share");

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_ORIGIN ?? "http://localhost:3000"),
  title: { default: "hiiigames: free games in your browser", template: "%s | hiiigames" },
  description: "Free games that open in your browser. No download, no sign-up, and no ad before you play.",
  openGraph: { siteName: "hiiigames", type: "website", ...(share ? { images: [share] } : {}) },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#4fd2f5", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${bagel.variable} ${figtree.variable}`}>
      <body className="flex min-h-svh flex-col">
        <ToyDefs />
        <Header />
        <main className="flex-1"><CoverProvider pictures={coverPictures()}>{children}</CoverProvider></main>
        <footer className="mt-20 rounded-t-[36px] bg-ink text-white max-md:pb-24">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-10 gap-y-6 px-6 py-10">
            <Link href="/" aria-label="hiiigames, back to the start"><Wordmark /></Link>
            <nav aria-label="About" className="flex flex-wrap gap-x-7 gap-y-1 font-medium [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:text-sun">
              <Link href="/developers">For developers</Link><a href={studio}>Developer Studio</a><Link href="/rules">Content rules</Link><Link href="/privacy">Privacy</Link>{contact && <a href={`mailto:${contact}`}>Contact</a>}
            </nav>
          </div>
        </footer>
        <Dock />
      </body>
    </html>
  );
}
