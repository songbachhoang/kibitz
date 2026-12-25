import type { Metadata } from "next";
import { ContactEmail } from "@/components/contact-email";
import { PRIVACY_UPDATED, PUBLISHER } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Matewise keeps your games and progress on your device. No accounts, no ads, no analytics.",
};

export default function PrivacyPage() {
  return (
    <article className="prose mx-auto max-w-3xl px-4 py-10 md:px-8 md:py-14">
      <h1>Privacy policy</h1>
      <p>Last updated: {PRIVACY_UPDATED}</p>
      <p>
        Matewise is a chess game review app for iPhone, with a web demo at this site. It is published by {PUBLISHER} (&ldquo;we&rdquo;).
      </p>

      <h2>In short</h2>
      <p>
        We don&rsquo;t collect personal information. Matewise has no accounts, no ads, no analytics and no tracking. Your games, reviews and
        progress stay on your device.
      </p>

      <h2>What stays on your device</h2>
      <p>
        The games you import, their reviews, your lessons and progress, your settings and the Chess.com or Lichess usernames you enter are
        stored on your phone (in the app) or in your browser (on the web demo). We don&rsquo;t receive a copy. Deleting the app, or clearing
        this site&rsquo;s data in your browser, deletes them.
      </p>
      <p>The chess engine (Stockfish) runs on your device, so your analysis never leaves it.</p>

      <h2>When Matewise goes online</h2>
      <ul>
        <li>
          <strong>Importing games.</strong> To fetch your games, Matewise sends the username you type to Chess.com&rsquo;s or
          Lichess&rsquo;s public API. Those services receive the request, including your IP address, under their own privacy policies:{" "}
          <a href="https://www.chess.com/legal/privacy">Chess.com</a> and <a href="https://lichess.org/privacy">Lichess</a>.
        </li>
        <li>
          <strong>New-game notifications.</strong> If you turn these on, the app checks the same public APIs in the background for games
          you played since the last check, and your phone shows the notification itself. Reminders for mistakes to review are scheduled
          on your phone and never go online. There is no notification server and no push token.
        </li>
        <li>
          <strong>Sharing a game.</strong> When you share a game, the link contains the game itself. We don&rsquo;t receive or store it.
        </li>
        <li>
          <strong>The web demo.</strong> On this site, imports pass through our server, hosted by Vercel, which forwards the username to
          Chess.com or Lichess. Like any web host, Vercel keeps short-lived request logs, including IP addresses, to run the service. We
          don&rsquo;t use them to identify or track anyone.
        </li>
      </ul>

      <h2>Children</h2>
      <p>Matewise collects no personal information from anyone, including children.</p>

      <h2>Changes</h2>
      <p>If this policy changes, we&rsquo;ll update this page and the date at the top.</p>

      <h2>Contact</h2>
      <p>
        Questions about privacy: <ContactEmail />.
      </p>
    </article>
  );
}
