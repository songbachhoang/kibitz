import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: { default: "Kibitz: free chess game review that teaches", template: "%s · Kibitz" },
  description:
    "Unlimited free game reviews for Chess.com and Lichess games. Fix each mistake on the spot and track your patterns over months.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${familjen.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line bg-card">
          <nav className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
            <Link href="/" className="font-display text-xl font-bold text-deep-ink">
              Kibitz
            </Link>
            <Link href="/" className="text-[15px] text-soft hover:text-ink">
              Games
            </Link>
            <Link href="/profile" className="text-[15px] text-soft hover:text-ink">
              My progress
            </Link>
            <span className="ml-auto hidden text-sm text-soft sm:inline">Unlimited reviews. Always free.</span>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line py-6 text-center text-sm text-soft">
          Analysis by{" "}
          <a href="https://github.com/nmrugg/stockfish.js" className="underline" target="_blank" rel="noreferrer">
            Stockfish 19
          </a>{" "}
          (free software, GPL-3), running on your device. Games stay in this browser.
        </footer>
      </body>
    </html>
  );
}
