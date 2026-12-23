// What an error email may say (go-live fix 10). Everything in it is written here or passes a narrow pattern, so a
// player's name, an email address, a key or an error's own words can never get into one. Pure: alert_text.test.ts.
export const PROBLEMS = {
  stripe_webhook: ["A Stripe webhook failed", "Stripe sent an event the site couldn't apply. Stripe sends it again by itself for about three days. Until it goes through, a payment, a lock or a cancellation may not show on the site."],
  stripe_signature: ["Stripe webhooks are being refused", "An event arrived with a signature that doesn't match STRIPE_WEBHOOK_SECRET. If this repeats, the secret in the settings isn't the one Stripe uses, and no payment will switch a team on."],
  second_subscription: ["An organization may be paying twice", "A second subscription appeared for an organization that already has one. The site ignored it. Look the organization up in Stripe, cancel the extra subscription and refund it."],
  exports: ["A data export failed", "After a lapse, someone's data export couldn't be built or fetched. The admin page for the organization can send the exports again."],
  reports_run: ["The report run failed", "Outing reports or recaps may not have been built or emailed. The daily run tries again."],
  projections_run: ["The projection run failed", "Some projections weren't updated. The last good ones still show. The next run tries again."],
  retention_run: ["The 12-month clean-up failed", "Nothing was half-deleted: it tries again tomorrow."],
  email: ["An email didn't go out", "The email service refused or didn't answer. The email could be an invite, a report, a data export or a contact message."],
  email_unsure: ["An email may not have gone out", "The server stopped or the email service broke while it was being sent, too long ago now to find out whether it went. It isn't sent again on a guess. For a data export, the admin page for the organization can send it again; the person can also download it from the site. A report or recap is on the site for the coach and the pitcher as always."],
  app_crash: ["The game app reported an error", "An iPad's game app hit an error in its own code. The coach may have seen something not work."],
  app_engine: ["The game app couldn't make a call", "The engine failed on a pitch and the coach was asked to enter it by hand."],
} as const;
export type Problem = keyof typeof PROBLEMS;

// the only details allowed: an id Stripe or the database made, a status or database code, a standard error's class, a
// place in the code (line:column), a version
const ALLOWED: Record<string, RegExp> = {
  org: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, team: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  event: /^evt_[A-Za-z0-9]{1,64}$/, code: /^[0-9A-Z]{3,8}$/, type: /^(Eval|Range|Reference|Syntax|Type|URI|Aggregate)?Error$/,
  at: /^\d{1,7}:\d{1,7}$/, app: /^\d{1,3}(\.\d{1,3}){1,3}$/, failed: /^\d{1,5}$/,
};
export type Detail = Partial<Record<keyof typeof ALLOWED, string | number | null | undefined>>;
export const isProblem = (x: unknown): x is Problem => typeof x === "string" && Object.hasOwn(PROBLEMS, x);

/** the details that pass, in a fixed order; anything else is dropped without a word */
export function cleanDetail(d: Record<string, unknown> = {}): string[] {
  return Object.keys(ALLOWED).flatMap((k) => { const v = d[k]; return (typeof v === "string" || typeof v === "number") && ALLOWED[k].test(String(v)) ? [`${k}: ${v}`] : []; });
}

/** the one-per-hour key: the problem, and for a double payment the organization too (each one needs a refund) */
export const alertKey = (p: Problem, d: Record<string, unknown> = {}) =>
  p === "second_subscription" && ALLOWED.org.test(String(d.org)) ? `${p}:${d.org}` : p;

export function alertMail(p: Problem, d: Record<string, unknown>, held: number, at: Date, to: string) {
  const [title, what] = PROBLEMS[p], bits = cleanDetail(d);
  const lines = [what, "", `When: ${at.toISOString().slice(0, 16).replace("T", " ")} UTC`, ...bits,
    ...(held ? [`It also happened ${held} more time${held === 1 ? "" : "s"} since the last email about it.`] : []),
    "", "The server log has the rest. You get at most one email an hour about each kind of problem."];
  return { to, subject: `PitchIQ alert: ${title}`, text: lines.join("\n"),
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#14181d;max-width:560px">${lines.map((l) => (l ? `<p style="margin:0 0 8px">${l}</p>` : "")).join("")}</div>` };
}
