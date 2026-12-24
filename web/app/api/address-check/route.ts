import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";

// TEMPORARY, staging only (ADDRESS_CHECK in apphosting.staging.yaml): where in x-forwarded-for is the visitor's own
// address? The caller sends a fingerprint of his own; the answer is how many addresses came and which positions, counted
// from the right, match it. Never an address. Removed in the same job.
export async function GET(req: NextRequest) {
  const mine = req.headers.get("x-check") || "", list = (req.headers.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (process.env.ADDRESS_CHECK !== "on") return new Response(null, { status: 404 });
  const at = list.flatMap((x, i) => (createHash("sha256").update(x.toLowerCase()).digest("hex") === mine ? [list.length - i] : []));
  return Response.json({ count: list.length, fromTheRight: at }, { headers: { "cache-control": "no-store" } });
}
