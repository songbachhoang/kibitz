import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Public pages only. Reviews and progress live in the visitor's browser, so they have nothing to index. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy", "/support"].map((path) => ({ url: `${SITE_URL}${path}` }));
}
