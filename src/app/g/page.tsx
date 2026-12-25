import type { Metadata } from "next";
import { SharedGame } from "@/components/SharedGame";

// Every shared link lands here with its game after the "#", which never reaches this server: the page is
// the same for all of them, and the browser reads the game (src/lib/share-link.ts).
export const metadata: Metadata = {
  title: "A shared chess game",
  description: "Play through the game move by move, or open it in Matewise for a free review.",
  robots: { index: false },
};

export default function SharedPage() {
  return <SharedGame />;
}
