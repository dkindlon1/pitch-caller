import "server-only";

// One email through Resend (spec: "Constraints and stack"). Without RESEND_API_KEY nothing is sent and the caller records
// "no_provider", so a lapse still builds the exports and each person can download theirs from the site. Tests point a
// test key ("re_test_...") at a local fake (RESEND_FAKE_API) that keeps what it gets. Never throws.
// key: this email's own name (https://resend.com/docs/dashboard/emails/idempotency-keys, read Dec 23, 2026). For 24 hours
// Resend sends nothing more under a key it has already sent, so a run that takes over an email a stopped server left
// unfinished can't send it twice; a changed body under the same key (a fresh link) is refused with 409, which says the
// first one went out.
export type Mail = { to: string; subject: string; text: string; html: string };
export type Sent = { status: "sent" | "failed" | "no_provider"; id?: string; error?: string; unsure?: boolean; retry?: boolean };
// unsure: failed, but it may have gone out (no answer, or the service itself broke), so only the same key may try it again.
// retry: it certainly didn't go out, and trying later can work (too many at once, or the service couldn't be reached)

/** Whether a provider is configured: emails recorded as "no_provider" are retried only once one is. */
export const hasProvider = () => !!process.env.RESEND_API_KEY && Date.now() - refusedAt > 10 * 60_000;
// A key the service doesn't accept (a placeholder, or one switched off) sends nothing, so it counts as no provider: the
// emails are recorded as "no_provider" and go out once a good key is set, instead of failing for good. While it's
// refused, the owed ones aren't tried again for ten minutes.
let refusedAt = -Infinity;
const badKey = (status: number, name?: string) => status === 401 || (status === 403 && name === "invalid_api_key");

const NOT_SENT = new Set(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"]);   // never reached the service

export async function deliver(m: Mail, idem?: string): Promise<Sent> {
  // without a verified domain of its own, Resend only sends from its test address (and only to the account owner)
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM || "PitchIQ <onboarding@resend.dev>";
  if (!key) return { status: "no_provider" };
  const base = key.startsWith("re_test_") && process.env.RESEND_FAKE_API ? process.env.RESEND_FAKE_API.replace(/\/$/, "") : "https://api.resend.com";
  try {
    const res = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...(idem ? { "idempotency-key": idem } : {}) },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({ from, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { id?: string; name?: string; message?: string } | null;
    if (idem && res.status === 409 && json?.name === "invalid_idempotent_request") return { status: "sent" };
    if (badKey(res.status, json?.name)) { refusedAt = Date.now(); console.error("the email service refused RESEND_API_KEY", res.status); return { status: "no_provider" }; }
    if (!res.ok) return { status: "failed", error: `${res.status} ${json?.message || ""}`.trim(), unsure: res.status === 409 || res.status >= 500, retry: res.status === 429 };   // 409: another run is sending it now
    return { status: "sent", id: json?.id };
  } catch (e) {
    const not = NOT_SENT.has(((e as Error).cause as { code?: string } | undefined)?.code || "");
    return { status: "failed", error: (e as Error).message, unsure: !not, retry: not };
  }
}
