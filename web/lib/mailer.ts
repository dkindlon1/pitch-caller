import "server-only";

// One email through Resend (spec: "Constraints and stack"). Without RESEND_API_KEY nothing is sent and the caller records
// "no_provider", so a lapse still builds the exports and each person can download theirs from the site. Tests point a
// test key ("re_test_...") at a local fake (RESEND_FAKE_API) that keeps what it gets. Never throws.
export type Mail = { to: string; subject: string; text: string; html: string };
export type Sent = { status: "sent" | "failed" | "no_provider"; id?: string; error?: string };

/** Whether a provider is configured: emails recorded as "no_provider" are retried only once one is. */
export const hasProvider = () => !!process.env.RESEND_API_KEY;

export async function deliver(m: Mail): Promise<Sent> {
  // without a verified domain of its own, Resend only sends from its test address (and only to the account owner)
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM || "PitchIQ <onboarding@resend.dev>";
  if (!key) return { status: "no_provider" };
  const base = key.startsWith("re_test_") && process.env.RESEND_FAKE_API ? process.env.RESEND_FAKE_API.replace(/\/$/, "") : "https://api.resend.com";
  try {
    const res = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (!res.ok) return { status: "failed", error: `${res.status} ${json?.message || ""}`.trim() };
    return { status: "sent", id: json?.id };
  } catch (e) {
    return { status: "failed", error: (e as Error).message };
  }
}
