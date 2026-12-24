// The visitor's network address, from the part of the request the visitor can't write (go-live fix 8). Pure:
// client_ip.test.ts.
// - Vercel sets x-vercel-forwarded-for itself and drops whatever the visitor sent. Read only on Vercel (VERCEL=1), since
//   anywhere else it's just a header anyone can send.
// - Google (Firebase App Hosting) ADDS three addresses to the end of x-forwarded-for: the visitor's, then two of its own.
//   Anything before those came from the visitor. TRUSTED_PROXIES says how many addresses follow the visitor's: 2, measured on
//   staging (Dec 23, 2026) with none, one and three made-up addresses in front. Too low, and everyone shares Google's
//   address and one count; too high, and a visitor picks his own.
// Anything else, or too few addresses: "unknown", one shared count, so a missing address never means no limit.
type Env = Record<string, string | undefined>;
const IP = /^[0-9a-fA-F:.]{3,45}$/;
const ok = (x: string | undefined) => (x && IP.test(x) ? network(x.toLowerCase()) : null);

/** An IPv6 line hands one home at least a /64, billions of addresses to switch between: those count as one visitor. */
function network(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;   // IPv4, also as ::ffff:203.0.113.9
  const [left, right] = ip.split("::"), l = left ? left.split(":") : [], r = right ? right.split(":") : [];
  const all = right === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

export function clientIp(headers: { get(name: string): string | null }, env: Env = process.env): string {
  if (env.VERCEL === "1") return ok(headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()) || "unknown";
  if (env.K_SERVICE) {   // Cloud Run, which Firebase App Hosting runs on
    const after = /^\d$/.test(env.TRUSTED_PROXIES || "") ? Number(env.TRUSTED_PROXIES) : 2;
    const list = (headers.get("x-forwarded-for") || "").split(",").map((x) => x.trim());
    return ok(list[list.length - 1 - after]) || "unknown";
  }
  return "unknown";
}
