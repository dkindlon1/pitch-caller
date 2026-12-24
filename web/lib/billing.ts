import "server-only";
import Stripe from "stripe";
import { serviceRpc } from "./supabase/admin";
import type { TeamPrice } from "./price";
import type { BillingAction } from "./stripe_events";

// Stripe for PitchIQ (Plan 2). One product, a yearly price per team (STRIPE_PRICE_ID), one subscription per
// organization whose quantity is its paid team count. No discount in the code (go-live fix 7): Checkout has a box for a
// code, and the codes are made in Stripe, one coach at a time.
// The API version is pinned (A5). Every state change comes back through the webhook; the calls here only ask Stripe.
export const API_VERSION = "2026-09-30.endive" as const;

export type BillingIds = { customer: string | null; subscription: string | null; sub_status: string | null; quantity: number | null;
  seats: number; active: number; owner_email: string | null };

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  // tests point a test key at a local fake Stripe (web/tests/fake_stripe.js); a live key never goes anywhere but Stripe
  const fake = key.startsWith("sk_test_") && process.env.STRIPE_FAKE_API ? new URL(process.env.STRIPE_FAKE_API) : null;
  return new Stripe(key, {
    apiVersion: API_VERSION, maxNetworkRetries: 2, appInfo: { name: "PitchIQ" },
    ...(fake ? { host: fake.hostname, port: fake.port, protocol: fake.protocol.replace(":", "") as "http" | "https" } : {}),
  });
}

export const billingConfigured = () => !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID && process.env.STRIPE_WEBHOOK_SECRET);

/** the yearly price per team, as Stripe has it now; null when Stripe doesn't answer or it isn't a plain yearly price */
export async function teamPrice(): Promise<TeamPrice | null> {
  const s = stripe(), id = process.env.STRIPE_PRICE_ID;
  if (!s || !id) return null;
  try {
    const p = await s.prices.retrieve(id, {}, { maxNetworkRetries: 0, timeout: 4000 });
    return p.unit_amount !== null && p.recurring?.interval === "year" && p.recurring.interval_count === 1 ? { cents: p.unit_amount, currency: p.currency } : null;
  } catch (e) { console.error("stripe price", (e as Error).message); return null; }
}

export const applyEvent = (e: Pick<Stripe.Event, "id" | "type" | "created">, a: BillingAction) =>
  serviceRpc<string>("pc_billing_event", { event_id: e.id, event_type: e.type, event_created: new Date(e.created * 1000).toISOString(), a });

export const billingIds = (org: string) => serviceRpc<BillingIds>("pc_billing_ids", { org });

// Checkout for the organization's teams (active and waiting). Only one is ever open for an organization (go-live fix 5):
// a second click, or a second tab, gets the same one back while it still says the right thing (same price, same number of
// teams), and otherwise the old one is closed before a new one opens. Stripe refuses to close one that was just paid, so
// a paid Checkout can never be followed by another: that answers "already_paid".
const ENDED = new Set(["canceled", "unpaid", "incomplete_expired"]);

async function stillOpen(s: Stripe, id: string, ids: BillingIds, price: string): Promise<string | null> {
  let cs: Stripe.Checkout.Session;
  try { cs = await s.checkout.sessions.retrieve(id, { expand: ["line_items"] }); }
  catch (e) { if ((e as { code?: string }).code === "resource_missing") return null; throw e; }   // made with other keys (test, then live): nobody can pay it here
  if (cs.status === "complete") {
    const sub = typeof cs.subscription === "string" ? cs.subscription : cs.subscription?.id;
    // paid, and that subscription is over: he's coming back, so a new Checkout is right
    if (sub && ENDED.has((await s.subscriptions.retrieve(sub)).status)) return null;
    throw new Error("already_paid");
  }
  if (cs.status !== "open") return null;
  const line = cs.line_items?.data[0];
  const customer = typeof cs.customer === "string" ? cs.customer : cs.customer?.id ?? null;
  // no customer of ours yet: one on the Checkout is the one Stripe made there when a card was declined, so it's still his
  if (cs.url && line?.quantity === ids.seats && line.price?.id === price && (!ids.customer || customer === ids.customer)) return cs.url;
  await close(s, id);
  return null;
}
async function close(s: Stripe, id: string) {
  try { await s.checkout.sessions.expire(id); }
  catch (e) {
    const now = (await s.checkout.sessions.retrieve(id)).status;
    if (now === "complete") throw new Error("already_paid");
    if (now !== "expired") throw e;   // expired: the other tab closed it a moment ago
  }
}

export async function checkoutUrl(org: string, origin: string): Promise<string> {
  const s = stripe(), price = process.env.STRIPE_PRICE_ID;
  if (!s || !price) throw new Error("not_configured");
  const ids = await billingIds(org);
  if (!ids.seats) throw new Error("no_teams");
  const was = await serviceRpc<string | null>("pc_checkout_open", { org });
  const open = was ? await stillOpen(s, was, ids, price) : null;
  if (open) return open;
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: ids.seats }],
    client_reference_id: org,
    metadata: { org_id: org, quantity: String(ids.seats) },
    subscription_data: { metadata: { org_id: org } },
    ...(ids.customer ? { customer: ids.customer } : ids.owner_email ? { customer_email: ids.owner_email } : {}),
    // the site says "by card": the dashboard's payment methods can't add others. (From API 2026-09-30 Stripe refuses
    // payment_method_types here; this is its replacement, and it can't show cards if they're turned off there.)
    allowed_payment_method_types: ["card"],
    wallet_options: { link: { display: "never" } },   // nor Link, which Stripe may still offer beside a card
    allow_promotion_codes: true,
    payment_method_collection: "always",   // also when a code makes today's total $0: the renewal needs a card
    success_url: `${origin}/app/billing?org=${org}&checkout=done`,
    cancel_url: `${origin}/app/billing?org=${org}&checkout=cancelled`,
  });
  if (!session.url) throw new Error("no_url");
  let kept: string | null;
  try { kept = await serviceRpc<string | null>("pc_checkout_keep", { org, was, fresh: session.id }); }
  catch (e) { await close(s, session.id); throw e; }   // not written down: it must not stay open
  if (kept === session.id) return session.url;
  // two clicks at once: the other one's Checkout was kept, so this one closes and both go to the same page
  await close(s, session.id);
  const theirs = kept ? await stillOpen(s, kept, ids, price) : null;
  if (!theirs) throw new Error("try_again");
  return theirs;
}

// Stripe's billing portal: the card, invoices and cancelling. Its configuration (STRIPE_PORTAL_CONFIG, set up in the
// Stripe dashboard) must not let customers change the quantity (A5): teams are added and removed here.
export async function portalUrl(org: string, origin: string): Promise<string> {
  const s = stripe();
  if (!s) throw new Error("not_configured");
  const ids = await billingIds(org);
  if (!ids.customer) throw new Error("no_customer");
  const cfg = process.env.STRIPE_PORTAL_CONFIG;
  const p = await s.billingPortal.sessions.create({ customer: ids.customer, return_url: `${origin}/app/billing?org=${org}`, ...(cfg ? { configuration: cfg } : {}) });
  return p.url;
}

/** The day a cancelled subscription ends (it was cancelled in the portal and runs to the end of the paid year), or null:
 *  not cancelled, or Stripe doesn't answer. Asked on the billing page only. */
export async function cancelledFor(org: string): Promise<string | null> {
  const s = stripe();
  if (!s) return null;
  try {
    const ids = await billingIds(org);
    if (!ids.subscription) return null;
    const sub = await s.subscriptions.retrieve(ids.subscription, {}, { maxNetworkRetries: 0, timeout: 4000 });
    const at = sub.cancel_at ?? (sub.cancel_at_period_end ? sub.items.data[0]?.current_period_end : null);
    return at && !ENDED.has(sub.status) ? new Date(at * 1000).toISOString() : null;
  } catch (e) { console.error("stripe subscription", (e as Error).message); return null; }
}

// Set the subscription's team count. "now": a new team, charged now for the rest of the year, and the change only goes
// through if the card pays (pending_if_incomplete). "next_year": a team removed (no refund: it stays until the year
// ends) or kept again (already paid this year); only the next renewal changes.
export async function setQuantity(org: string, quantity: number, charge: "now" | "next_year"): Promise<void> {
  const s = stripe();
  if (!s) throw new Error("not_configured");
  const ids = await billingIds(org);
  if (!ids.subscription) throw new Error("no_subscription");
  const sub = await s.subscriptions.retrieve(ids.subscription);
  const item = sub.items.data[0];
  if (!item) throw new Error("no_item");
  if (item.quantity === quantity) return;
  await s.subscriptions.update(ids.subscription, {
    items: [{ id: item.id, quantity }],
    proration_behavior: charge === "now" ? "always_invoice" : "none",
    ...(charge === "now" ? { payment_behavior: "pending_if_incomplete" as const } : {}),
  });
}
