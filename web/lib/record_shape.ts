// Analytics A4f (Drew's eighth set, ruling 3): the pitch's own shape tag in the pitcher record (public.pitchers.doc,
// pitches[].shape), which the engine already uses. Dashboard code only: it is fenced like every A4 module (the A0 fenced
// files, web/lib/dash_fetch.test.ts, must never import it, directly or through a third file). It reads; it never writes:
// nothing here, and nothing in the dashboard, writes the pitcher record.
//
// The dashboard hands in each pitch after v11Pitch (lib/engine_server.ts), the same migration (engine.js migratePitch)
// the iPad applies to the record before the engine sees it, so a tag with a card here is the tag the engine uses. A tag
// with no card (no bundle tag of that name for that kind) is not used by the engine: the bundle has no profile for it, and
// the iPad blanks it when it migrates a record (app/db.js migratePitcherV11). The dashboard still shows it, in words only
// (ruling 3), and it matches no fit note.
//
// What it decides:
//   - "In his record: <shape>" is a line of its own, separate from "You said" / "He said".
//   - Fit notes follow the record: when the record has a tag, a fit note reads the pitch's shape from it, even if a
//     perceived pick says otherwise (the sheet then shows both). When the record has no tag, the perceived card counts,
//     as in A4.
//   - A record tag with no matching bundle tag for that kind has no card: it is shown in words only, and it matches no
//     fit note.
import { CARDS, type Card } from "./shape_cards.ts";

export type RecordTag = { tag: string; card: Card | null };

/** the record's tag for a pitch (already in v1.1 kind and shape); null when the record has none */
export function recordTag(p: { kind: string; shape?: string | null }): RecordTag | null {
  const tag = typeof p.shape === "string" ? p.shape.trim() : "";
  if (!tag) return null;
  // only a card that maps to this exact bundle tag for this kind (never a words-only card)
  return { tag, card: CARDS.find((c) => c.kind === p.kind && c.tag === tag) || null };
}

/** the record against his pick: what the sheet says about the two */
export type Compare = "none" | "record" | "said" | "agree" | "differ";
export function compare(rec: RecordTag | null, saidCard: string | null): Compare {
  if (!rec) return saidCard ? "said" : "none";
  if (!saidCard) return "record";
  return rec.card && rec.card.id === saidCard ? "agree" : "differ";
}

/** the shape a fit note reads for a pitch: the record's when it has a tag (a tag with no card matches no note), else
 *  his card */
export function fitShape(rec: RecordTag | null, saidCard: string | null): string | null {
  if (rec) return rec.card ? rec.card.id : `record:${rec.tag}`;
  return saidCard;
}
