import type { NextConfig } from "next";
import { BASE_PATH, SITE_URL } from "./src/lib/site";

// The addresses used before the move to LiveSoft. Links to them are in the wild (a browser keeps the
// game after the "#" when it follows a redirect). Pages under /matewise are left alone: LiveSoft reads them from here.
const OLD_HOSTS = "(matewise-app|kibitz-lac)\\.vercel\\.app";
const OLD_PAGES = ["/", "/g", "/privacy", "/support", "/profile", "/review/:id"];

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  redirects: async () =>
    OLD_PAGES.map((source) => ({
      source,
      destination: `${SITE_URL}${source === "/" ? "" : source}`,
      has: [{ type: "host" as const, value: OLD_HOSTS }],
      basePath: false as const,
      permanent: true,
    })),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
