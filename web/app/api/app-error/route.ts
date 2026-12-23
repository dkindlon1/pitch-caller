import { alertOwner } from "@/lib/alerts";
import { cleanDetail } from "@/lib/alert_text";

// The game app says it hit an error (app/roster.js reportProblem). It sends no names and no error text: only which kind,
// the error's class, a place in the code and the app's version, and lib/alert_text.ts drops anything else. Open to
// signed-out devices, since an app that broke may not be able to sign in; at most one email an hour per kind either way,
// and this server asks the database about each kind at most once a minute.
const KIND = { crash: "app_crash", engine: "app_engine" } as const;
const asked = new Map<string, number>();

export async function POST(request: Request) {
  const text = await request.text().catch(() => "");
  let b: Record<string, unknown> | null = null;
  if (text.length <= 1000) try { b = JSON.parse(text); } catch { b = null; }
  const problem = b && typeof b.kind === "string" && Object.hasOwn(KIND, b.kind) ? KIND[b.kind as keyof typeof KIND] : null;
  if (!b || !problem) return new Response(null, { status: 400 });
  const now = Date.now();
  if (now - (asked.get(problem) ?? 0) >= 60_000) {
    asked.set(problem, now);
    const detail = { type: b.type, at: b.at, app: b.app };
    console.error("game app reported", problem, JSON.stringify(cleanDetail(detail)));
    await alertOwner(problem, detail);
  }
  return new Response(null, { status: 204 });
}
