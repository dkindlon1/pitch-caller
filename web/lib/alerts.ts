import "server-only";
import { alertKey, alertMail, type Problem } from "./alert_text.ts";
import { deliver } from "./mailer.ts";
import { serviceRpc } from "./supabase/admin.ts";

// Emails PitchIQ's owner when something fails on its own, where nobody would see it (go-live fix 10). The address is the
// ALERT_EMAIL setting; without it (or an email service) the server log is all there is. At most one email per problem
// per hour across every server (pc_alert_due). When the database is what's down, this server keeps its own count.
// What an email may say is decided in alert_text.ts. Never throws, so it can't make a failure worse.
const HOUR = 3_600_000, own = new Map<string, number>();

export async function alertOwner(problem: Problem, detail: Record<string, unknown> = {}): Promise<void> {
  try {
    const to = process.env.ALERT_EMAIL;
    if (!to || !process.env.RESEND_API_KEY) return;
    const key = alertKey(problem, detail), now = Date.now();
    let held = 0;
    try {
      const r = await serviceRpc<{ send: boolean; held: number }>("pc_alert_due", { what: key });
      if (!r.send) return;
      held = r.held;
    } catch {
      if (now - (own.get(key) ?? -HOUR) < HOUR) return;
      own.set(key, now);
    }
    const mail = alertMail(problem, detail, held, new Date(now), to);
    if ((await deliver(mail)).status === "sent") return;
    await new Promise((r) => setTimeout(r, 1500));   // the email service may only be busy: once more
    if ((await deliver(mail)).status === "sent") return;
    console.error("alert email not sent", problem);
    own.delete(key);   // the hour starts at an email that went out: the next failure tries again
    await serviceRpc("pc_alert_undo", { what: key });
  } catch { console.error("alert failed", problem); }
}

/** the safe part of an error, for an alert's detail: its class and the database's code, never its words */
export const errorDetail = (e: unknown) => ({ type: (e as Error)?.name, code: (e as { code?: string })?.code });
