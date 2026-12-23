import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Matewise: free chess game review",
    short_name: "Matewise",
    description: "Unlimited free game reviews for Chess.com and Lichess games.",
    start_url: "/",
    display: "standalone",
    background_color: "#1a2747",
    theme_color: "#1a2747",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
