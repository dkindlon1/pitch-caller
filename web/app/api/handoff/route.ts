import { unseal } from "@/lib/handoff";

// The game app opens the website's sealed sign-in (lib/handoff.ts): who it's for, and the single-use token it exchanges
// with Supabase itself. A box that's over two minutes old, changed or made up answers 410 and says nothing more.
export async function POST(request: Request) {
  const reply = (body: unknown, status: number) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return reply({ error: "not_configured" }, 503);
  const body = await request.json().catch(() => null);
  const h = unseal(body?.pq, key);
  return h ? reply(h, 200) : reply({ error: "expired" }, 410);
}
