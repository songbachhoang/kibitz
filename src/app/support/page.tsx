import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail } from "@/components/contact-email";
import { ISSUES_URL, SOURCE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Support",
  description: "Help with Matewise: importing games, where your data lives, reminders, and how to reach us.",
};

export default function SupportPage() {
  return (
    <article className="prose mx-auto max-w-3xl px-4 py-10 md:px-8 md:py-14">
      <h1>Support</h1>
      <p>
        Email us at <ContactEmail /> and we&rsquo;ll get back to you. Found a bug? You can also <a href={ISSUES_URL}>report it on GitHub</a>.
      </p>

      <h2>How do I import my games?</h2>
      <p>
        Type your Chess.com or Lichess username on the home screen. Matewise fetches your recent public games and reviews each one on your
        phone. New games arrive each time you open the app.
      </p>

      <h2>Is it really free?</h2>
      <p>Yes. Every review is free, with no daily limit, no account and no ads.</p>

      <h2>Where are my games stored?</h2>
      <p>
        On your phone only. We don&rsquo;t have a copy, so we can&rsquo;t restore them if you delete the app. See the{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>How do I delete my data?</h2>
      <p>Delete the app. Everything Matewise stored goes with it.</p>

      <h2>How do I get notifications?</h2>
      <p>
        In Matewise&rsquo;s Settings, turn on &ldquo;Mistakes to review&rdquo; or &ldquo;New games&rdquo; and allow notifications when
        asked. If they stopped, check that notifications for Matewise are on in your phone&rsquo;s Settings. iOS decides how often the
        new-games check runs, so it can take a few hours.
      </p>

      <h2>Why does a review take a few seconds?</h2>
      <p>The Stockfish engine analyses every move on your phone rather than on a server. Longer games take longer.</p>

      <h2>Is the source code available?</h2>
      <p>
        Yes. Matewise is free software under the GPL, version 3 or later: <a href={SOURCE_URL}>github.com/songbachhoang/kibitz</a>.
      </p>
    </article>
  );
}
