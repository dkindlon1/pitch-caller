import { getUser } from "@/lib/supabase/server";

// Who this browser's website sign-in is, for the game app to say so when someone signs out of it (they're two sign-ins on
// one device). Same-site only: it reads the caller's own cookies and carries no CORS headers.
export async function GET() {
  const user = await getUser();
  return Response.json({ email: user?.email ?? null }, { headers: { "cache-control": "no-store" } });
}
