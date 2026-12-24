import "server-only";
import { alertOwner, errorDetail } from "./alerts";
import { runLapse } from "./exports";
import { askParent, owedParents, runReports } from "./report_jobs";
import { serviceRpc } from "./supabase/admin";

// The server can stop in the middle of anything, and what it was doing after its answer (Next's after()) is gone. The
// retention job, which the reports job calls too, finishes what's left: the exports and emails of every lapse in the last 30 days, and report
// emails and a parent's approval email that were being sent, or that waited for an email service. Safe to run twice, or on two hosts at once: a file is
// recorded once, and an email is claimed by one run (20261223040000_mail_claims.sql). Never throws; failed says how many
// parts did (each one also tells the owner), so the job can answer with an error and be tried again.
type Unfinished = { orgs: string[]; mails: { team: string; kind: string; pitcher: string; ref: string }[]; unsure: number };

export async function finishUnfinished(site: string): Promise<{ lapses: number; failed: number }> {
  const out = { lapses: 0, failed: 0 };
  const part = async (problem: "exports" | "reports_run", detail: Record<string, unknown>, fn: () => Promise<unknown>) => {
    try { await fn(); } catch (e) { out.failed++; console.error("unfinished work failed", problem, detail, (e as Error).message); await alertOwner(problem, { ...detail, ...errorDetail(e) }); }
  };
  let u: Unfinished = { orgs: [], mails: [], unsure: 0 };
  await part("exports", {}, async () => { u = await serviceRpc<Unfinished>("pc_unfinished", {}); });
  if (u.unsure) { await alertOwner("email_unsure", { failed: u.unsure }); await part("exports", {}, () => serviceRpc("pc_unfinished", { mark: true })); }
  for (const org of u.orgs) await part("exports", { org }, async () => { const r = await runLapse({ org }, site); if (r.files || Object.keys(r.emails).length) { out.lapses++; console.log("lapse exports finished", org, JSON.stringify(r)); } });
  for (const m of u.mails.filter((x) => x.kind === "share_request")) await part("reports_run", { team: m.team }, () => askParent(site, m.team, m.pitcher, m.ref));
  let parents: Awaited<ReturnType<typeof owedParents>> = [];
  await part("reports_run", {}, async () => { parents = await owedParents(); });
  for (const m of parents) await part("reports_run", { team: m.team }, () => askParent(site, m.team, m.pitcher, m.ref));
  for (const team of new Set(u.mails.filter((x) => x.kind !== "share_request").map((x) => x.team))) await part("reports_run", { team }, () => runReports(site, team));
  return out;
}
