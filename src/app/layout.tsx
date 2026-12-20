import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL, SOURCE_URL } from "@/lib/site";
import { RouteProvider } from "@/providers/router-provider";
import { Theme } from "@/providers/theme";
import { cx } from "@/utils/cx";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Matewise: free chess game review that teaches", template: "%s · Matewise" },
  description:
    "Unlimited free game reviews for Chess.com and Lichess games. Fix each mistake on the spot and track your patterns over months.",
  openGraph: { type: "website", siteName: "Matewise" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "light dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cx(inter.variable, "flex min-h-dvh flex-col bg-primary antialiased")}>
        <RouteProvider>
          <Theme>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-secondary">
              <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-tertiary md:px-8">
                Analysis by{" "}
                <a href="https://github.com/nmrugg/stockfish.js" className="underline underline-offset-2 hover:text-secondary" target="_blank" rel="noreferrer">
                  Stockfish 19
                </a>{" "}
                (GPL-3), running on your device. Your games stay in this browser.
                <nav aria-label="Footer" className="mt-2 flex gap-4">
                  <Link href="/privacy" className="underline underline-offset-2 hover:text-secondary">Privacy</Link>
                  <Link href="/support" className="underline underline-offset-2 hover:text-secondary">Support</Link>
                  <a href={SOURCE_URL} className="underline underline-offset-2 hover:text-secondary" target="_blank" rel="noreferrer">Source code</a>
                </nav>
              </div>
            </footer>
          </Theme>
        </RouteProvider>
      </body>
    </html>
  );
}
