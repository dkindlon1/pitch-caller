// The site's own address, the one place it's worked out: SITE_URL (web/.env.example) wins everywhere, because behind a
// host's proxy (Firebase App Hosting) the address a request arrives with is the host's internal one. Pure: site.test.ts.
type Get = { get(name: string): string | null };
const configured = () => (process.env.SITE_URL || "").trim().replace(/\/+$/, "");

/** for every link the site builds (invites, emails, Stripe's way back): SITE_URL, else the address in use */
export const siteOrigin = (headers: Get) => configured() || `${headers.get("x-forwarded-proto")?.split(",")[0].trim() || "http"}://${headers.get("host")}`;

/** a redirect inside the site: the path only, so the visitor stays on the address he's using (behind a proxy the server's
 *  own idea of its address, request.url, can be 0.0.0.0) */
export const goTo = (path: string, status = 303) => new Response(null, { status, headers: { Location: path } });

/** for pages built ahead of any request (share images, robots.txt, the sitemap): SITE_URL at build time, else localhost */
export const SITE_ORIGIN = configured() || "http://localhost:3000";
