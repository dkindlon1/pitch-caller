import { resolve } from "node:path";
import type { NextConfig } from "next";

// This folder is the whole app: without it Next takes the repository as the root (two lock files), and Firebase's build
// tool looks for .next/standalone/.next/routes-manifest.json and doesn't find it. Next is always run from here.
const root = resolve(process.cwd());

// Server Actions (sign-in, billing, invites) are refused unless the browser's address matches the one the request arrived
// with. Behind Firebase the two differ (the server has an internal name), so SITE_URL's own address counts too: that one
// and no other. Fixed when the site is built, so a new SITE_URL needs a new build.
function allowedOrigins(): string[] {
  const site = (process.env.SITE_URL || "").trim();
  if (!site) return [];
  let host = "";
  try { host = new URL(site).host; } catch {}
  if (!/^https?:\/\//.test(site) || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) throw new Error("SITE_URL must be the site's full address, like https://pitchiq.example");
  return [host];
}

// Search engines stay out unless SEARCH_INDEXING is exactly "on", which only production's own settings say
// (docs/RUNBOOK_firebase_2026.md 2.5). Forgotten or misspelled, it hides the site. app/robots.ts reads it too. Fixed when the
// site is built.
const hidden = process.env.SEARCH_INDEXING !== "on";

// On every answer. No rule about scripts: the game app is one page with its scripts inside it.
const everywhere = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  ...(hidden ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: root,
  turbopack: { root },
  // Every file of public/ goes into the bundle Firebase serves. Google's build tool 14.0.21 skips its own copy when Next has
  // already put a few of them there, and the game app was a 404 (scripts/apphosting/check_public.mjs checks it).
  outputFileTracingIncludes: { "/*": ["./public/**/*"] },
  cacheComponents: true,
  partialPrefetching: true,
  // The stylesheet is small and most visitors are new, so it ships inside the HTML instead of blocking on a request.
  // uploads send up to 5000 normalized pitches in one Server Action (Vercel allows 4.5 MB per request)
  experimental: { inlineCss: true, serverActions: { bodySizeLimit: "4mb", allowedOrigins: allowedOrigins() } },
  // The game app lives at /app/game/ with the trailing slash: its service worker's scope is /app/game/, and a path
  // without the slash would fall outside it (and outside offline use).
  skipTrailingSlashRedirect: true,
  // (the page itself moves from /app/game to /app/game/ before it registers the worker: a redirect rule here would
  // match both spellings and loop)
  async rewrites() {
    return [{ source: "/app/game/", destination: "/app/game/index.html" }, { source: "/app/game", destination: "/app/game/index.html" }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: everywhere },
      // starting a game hands the game app a key in the address: this answer names no page to anyone (Next drops a header the
      // route sets itself when one is set here)
      { source: "/app/t/:team/games/:game/open", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      // a new worker (and so a new version of the app) is found the next time the app opens with a signal
      { source: "/app/game/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/app/game/" }] },
      { source: "/portal-sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/app/game/index.html", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default nextConfig;
