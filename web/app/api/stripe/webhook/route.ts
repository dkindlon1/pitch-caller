import { after } from "next/server";
import type Stripe from "stripe";
import { applyEvent, stripe } from "@/lib/billing";
import { alertOwner, errorDetail } from "@/lib/alerts";
import { runLapse } from "@/lib/exports";
import { normalize, withSubscription } from "@/lib/stripe_events";
import { siteOrigin } from "@/lib/site";

// Stripe's webhook (spec: "Billing and lockout", A5). The signature is checked on the raw body; each event is applied
// once, in one transaction with its effect (pc_billing_event). A database failure answers 500 so Stripe sends it again.
const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

let refusedAt = 0;
export async function POST(request: Request) {
  const s = stripe(), secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return reply({ error: "not_configured" }, 503);
  const sig = request.headers.get("stripe-signature");
  const body = await request.text();
  let event: Stripe.Event;
  try {
    if (!sig) throw new Error("no signature");
    event = s.webhooks.constructEvent(body, sig, secret);
  } catch {
    // anyone can post here, so this server asks about it at most once a minute
    if (sig && Date.now() - refusedAt >= 60_000) { refusedAt = Date.now(); await alertOwner("stripe_signature"); }   // most likely the wrong STRIPE_WEBHOOK_SECRET: every payment would fail
    return reply({ error: "bad_signature" }, 400);
  }
  const said = normalize(event);
  if (!said) return reply({ result: "ignored" });
  try {
    // a paid Checkout says how many teams, not until when: ask for its subscription (lib/stripe_events.ts). If Stripe can't
    // say now, this answers 500 and Stripe sends the event again.
    const action = event.type.startsWith("checkout.session.") && said.status === "active" && said.subscription
      ? withSubscription(said, await s.subscriptions.retrieve(said.subscription)) : said;
    const result = await applyEvent(event, action);
    // one Checkout at a time should make this impossible (lib/billing.ts); if it happens anyway, someone needs a refund
    if (result === "second_subscription") await alertOwner("second_subscription", { org: action.org, event: event.id });
    // a lapse: build and email everyone's exports once Stripe has its answer (spec: "Billing and lockout"). Running it
    // again for the same lapse only fills gaps: the daily jobs do (lib/unfinished.ts), in case this fails or the server stops.
    if (result === "applied" && action.status === "locked") {
      const site = siteOrigin(request.headers);
      after(async () => {
        try { console.log("lapse exports", event.id, JSON.stringify(await runLapse(action, site))); }
        catch (e) { console.error("lapse exports failed", event.id, (e as Error).message); await alertOwner("exports", { event: event.id, ...errorDetail(e) }); }
      });
    }
    return reply({ result });
  } catch (e) {
    console.error("stripe webhook", event.id, event.type, (e as Error).message);
    await alertOwner("stripe_webhook", { event: event.id, ...errorDetail(e) });
    return reply({ error: "not_applied" }, 500);
  }
}
export const maxDuration = 300;   // the lapse exports run after the reply (after())
