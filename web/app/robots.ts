import { SITE_ORIGIN } from "@/lib/site";
import type { MetadataRoute } from "next";

// Closed to everyone unless SEARCH_INDEXING is "on" (production only; next.config.ts says the same in a header).
// Then: the public pages are open to search engines; the signed-in app, the admin pages, invites and the API are not.
export default function robots(): MetadataRoute.Robots {
  if (process.env.SEARCH_INDEXING !== "on") return { rules: { userAgent: "*", disallow: "/" } };
  const site = SITE_ORIGIN;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app", "/admin", "/api", "/join", "/auth"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
