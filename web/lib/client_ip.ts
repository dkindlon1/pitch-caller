// The visitor's network address, from the part of the request the visitor can't write (go-live fix 8). Pure:
// client_ip.test.ts.
// - Vercel sets x-vercel-forwarded-for itself and drops whatever the visitor sent. Read only on Vercel (VERCEL=1), since
//   anywhere else it's just a header anyone can send.
// - Google's load balancer (Firebase App Hosting) ADDS two addresses to the end of x-forwarded-for: the visitor's, then
//   its own. Anything before those came from the visitor. TRUSTED_PROXIES says how many addresses follow the visitor's
//   (1 unless a check on the real host shows otherwise).
// Anything else, or too few addresses: "unknown", one shared count, so a missing address never means no limit.
type Env = Record<string, string | undefined>;
const IP = /^[0-9a-fA-F:.]{3,45}$/;
const ok = (x: string | undefined) => (x && IP.test(x) ? x.toLowerCase() : null);

export function clientIp(headers: { get(name: string): string | null }, env: Env = process.env): string {
  if (env.VERCEL === "1") return ok(headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()) || "unknown";
  if (env.K_SERVICE) {   // Cloud Run, which Firebase App Hosting runs on
    const after = /^\d$/.test(env.TRUSTED_PROXIES || "") ? Number(env.TRUSTED_PROXIES) : 1;
    const list = (headers.get("x-forwarded-for") || "").split(",").map((x) => x.trim());
    return ok(list[list.length - 1 - after]) || "unknown";
  }
  return "unknown";
}
