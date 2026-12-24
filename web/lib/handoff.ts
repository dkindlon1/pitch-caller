import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// The website's sign-in for the game app: a single-use sign-in link made for this account on the server (Supabase's magic
// link, never emailed), sealed with its time so it's dead after two minutes, whatever the project's own limit is. It goes
// in the address's #fragment, which never reaches a server or a log. The game app sends the box back (/api/handoff), learns
// who it's for, and exchanges what's inside for its own session, which works once. Its own session, not a copy of the
// website's: two copies of one refresh token would end both. No password is ever in it. Tests: handoff.test.ts.
export const HANDOFF_MS = 120000;
export type Handoff = { hash: string; user: string; email: string };

const keyOf = (secret: string) => createHash("sha256").update("pitchiq-handoff:" + secret).digest();

export function seal(h: Handoff, secret: string, now = Date.now()): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", keyOf(secret), iv);
  const body = Buffer.concat([c.update(JSON.stringify({ ...h, at: now }), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("hex");
}

/** what's in the box, or null when it's too old, changed, or not ours */
export function unseal(box: unknown, secret: string, now = Date.now()): Handoff | null {
  if (typeof box !== "string" || box.length < 60 || box.length > 4000 || !/^(?:[0-9a-f]{2})+$/.test(box)) return null;
  try {
    const b = Buffer.from(box, "hex"), d = createDecipheriv("aes-256-gcm", keyOf(secret), b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    const { hash, user, email, at } = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"));
    const age = now - at;
    return age >= -5000 && age <= HANDOFF_MS ? { hash, user, email } : null;   // two servers' clocks can differ a little
  } catch { return null; }
}

/** a sealed sign-in for this account, or "" when the server can't make one (the game app then asks for the password itself) */
export async function makeHandoff(user: { id: string; email: string | null }): Promise<string> {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !user.email) return "";
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/admin/generate_link`, {
      method: "POST", cache: "no-store",
      headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ type: "magiclink", email: user.email }),
    });
    const j = await res.json().catch(() => null);
    if (res.ok && j && typeof j.hashed_token === "string" && j.id === user.id) return seal({ hash: j.hashed_token, user: user.id, email: user.email }, key);
  } catch {}
  return "";
}

/** the game app's address for a team (and a planned game), with the sign-in in the fragment */
export function gameAppUrl(q: Record<string, string>, hand: string) {
  return `/app/game/?${new URLSearchParams(q)}${hand ? `#pq=${hand}` : ""}`;
}
