// Analytics A4: perceived shape and arm slot on the dashboard (Drew's seventh set). Reads the two portal-only tables
// (migration 20261219000000_perceived_shape.sql, local only until Drew decides) with the signed-in person's own session,
// so the database's read rule decides who sees what. Nothing here is read by the public recap, the share link, the PDFs,
// the exports or the emails, and nothing here writes the pitcher record or reaches the engine (ruling 6).
import type { SB } from "./report_fetch.ts";
import { cardById, type Card, type HowMuch, type Slot4, SLOTS4, HOW_MUCH } from "./shape_cards.ts";

export type ShapeRow = { pitch_id: string; card: string; how_much: string | null; set_as: "player" | "coach"; updated_at: string };
export type SlotRow = { slot: string; set_as: "player" | "coach"; updated_at: string };
export type Perceived = { ready: boolean; shapes: ShapeRow[]; slot: SlotRow | null };

const missing = (e: unknown) => { const code = (e as { code?: string } | null)?.code; return code === "PGRST205" || code === "42P01"; };

/** His cards and his arm slot. Where the tables don't exist yet: nothing, and `ready: false` (the screen says so). */
export async function loadPerceived(sb: SB, team: string, pitcher: string): Promise<Perceived> {
  const [s, l] = await Promise.all([
    sb.from("perceived_shapes").select("pitch_id, card, how_much, set_as, updated_at").eq("program_id", team).eq("pitcher_id", pitcher).order("pitch_id").limit(200),
    sb.from("perceived_slots").select("slot, set_as, updated_at").eq("program_id", team).eq("pitcher_id", pitcher).limit(1),
  ]);
  if (s.error) { if (missing(s.error)) return { ready: false, shapes: [], slot: null }; throw new Error(s.error.message); }
  if (l.error) { if (missing(l.error)) return { ready: false, shapes: [], slot: null }; throw new Error(l.error.message); }
  return { ready: true, shapes: (s.data || []) as ShapeRow[], slot: ((l.data || []) as SlotRow[])[0] || null };
}

/**
 * A4f (Drew's eighth set, ruling 2): the words follow who set the pick. His own pick reads "You said" on his screen and
 * "He said" on a coach's; a coach's pick reads "Your coach said" on his screen and "Coach set" on a coach's. A parent
 * signed in on his account sees what he sees (asPlayer). The old "You said … (set by a coach)" form is gone.
 */
export const saidLabel = (asPlayer: boolean, by: "player" | "coach" | null) =>
  by === "coach" ? (asPlayer ? "Your coach said" : "Coach set") : asPlayer ? "You said" : "He said";
/** merge pass (Drew's ninth set, ruling 2): the pitch sheet's clear button follows who set the pick, as saidLabel does:
 *  "Clear your pick" / "Clear his pick" for his own pick, "Clear your coach’s pick" / "Clear the coach’s pick" for a coach's */
export const clearLabel = (asPlayer: boolean, by: "player" | "coach" | null) =>
  by === "coach" ? (asPlayer ? "Clear your coach’s pick" : "Clear the coach’s pick") : asPlayer ? "Clear your pick" : "Clear his pick";

export type PitchShape =
  | { state: "none"; stale: Card | null }                                 // no card (stale: a card picked when the pitch was another kind)
  | { state: "said"; card: Card; how: HowMuch | null; by: "player" | "coach" }      // his words only: a chip, never a dot
  | { state: "measured" }                                                 // uploads, no card
  | { state: "both"; card: Card; how: HowMuch | null; by: "player" | "coach" };     // uploads win; the card is a muted line, labelled by who set it (saidLabel)

/**
 * One pitch's perceived shape against its measured data (ruling 5: as soon as an upload of that pitch exists, the
 * measured data is shown and the card is a muted line, labelled by who set it; the two never share a number). `uploads` is above zero
 * as soon as any upload of that pitch exists (the dashboard passes PitchHistory.uploads + developing). A card picked for a different kind (the pitch's
 * type was changed since) is not shown as his shape; the sheet says it was for another kind.
 */
export function pitchShape(pitch: { id: string; kind: string }, rows: ShapeRow[], uploads: number): PitchShape {
  const r = rows.find((x) => x.pitch_id === pitch.id), card = r ? cardById(r.card) : null;
  const fits = !!card && card.kind === pitch.kind;
  const how = r && (HOW_MUCH as readonly string[]).includes(r.how_much || "") ? (r.how_much as HowMuch) : null;
  if (uploads > 0) return fits ? { state: "both", card: card!, how, by: r!.set_as } : { state: "measured" };
  return fits ? { state: "said", card: card!, how, by: r!.set_as } : { state: "none", stale: card };
}

export type SlotView = { pick: Slot4 | null; by: "player" | "coach" | null; measured: { ft: number; n: number } | null; superseded: boolean };
/**
 * Ruling 3: the arm slot pick, or, once an upload carries release height for him, the measured release height, with the
 * pick shown as superseded. Release height is the average of every upload pitch with one that isn't excluded, to one
 * decimal (developing pitches count: release height is his, not the pitch's).
 */
export function slotView(row: SlotRow | null, ups: { rel_height_ft: number | null; excluded?: boolean | null }[]): SlotView {
  const pick = row && (SLOTS4 as readonly string[]).includes(row.slot) ? (row.slot as Slot4) : null;
  const hs = ups.filter((u) => !u.excluded && typeof u.rel_height_ft === "number" && Number.isFinite(u.rel_height_ft)).map((u) => u.rel_height_ft as number);
  const measured = hs.length ? { ft: Math.round((hs.reduce((a, v) => a + Math.round(v * 100), 0) / hs.length) / 10) / 10, n: hs.length } : null;
  return { pick, by: pick ? row!.set_as : null, measured, superseded: !!pick && !!measured };
}

/** A4d, ruling 9: the team switch from A3c (programs.projected_players), read as the signed-in person. Only a player's
 *  (or his parent's) view needs it; a read that fails counts as off. */
export async function fitPlayersSee(sb: SB, team: string, asPlayer: boolean): Promise<boolean> {
  if (!asPlayer) return true;
  const t = await sb.from("programs").select("projected_players").eq("id", team).limit(1);
  return !t.error && (t.data as { projected_players?: boolean }[] | null)?.[0]?.projected_players === true;
}
