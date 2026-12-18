// Projected v1 (A3c): one pitcher's logged game events and pitcher record -> the projection's input (projected.ts).
// Pure. Only pitches PitchIQ called (the event's source "engine": the V1.4 game screen's call, with its `aim`, an intent
// and a spot) are used, because the projection re-computes the engine's chances for the call that was made (Drew's ruling
// 5: "only PitchIQ-called V1.4 pitches are used"). A pitch the coach called by hand ("manual") or logged without a call is
// left out and counted (decided by the loop, flagged). The pitch a result belongs to follows the pitch actually thrown (report_data
// pitchResolver, the reports' own rule on a cross-up). Results are mapped to the engine's six words.
import { countOf, hitterSide } from "./report_outcomes.ts";
import { pitchesOf, pitchResolver, type Ev } from "./report_data.ts";
import type { ArsenalPitch, ProjRow, Res } from "./projected.ts";

export type PitcherPitch = { id?: string | null; name?: string | null; kind?: string | null; shape?: string | null; strike_grade?: unknown; confidence_grade?: unknown };
const RES_MAP: Record<string, Res> = { ball: "ball", hbp: "hbp", cstrike: "called", whiff: "whiff", foul: "foul", play: "inplay" };
const INTENTS = new Set(["strike", "chase_up", "chase_down", "chase_away"]);

/** a grade as the game app's adapter reads it (engine_v14_adapter.js grade10): a positive number, else none */
export function grade(v: unknown): number | null {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function arsenalOf(pitches: PitcherPitch[]): ArsenalPitch[] {
  return pitches.filter((p) => p && p.id).map((p) => ({ id: String(p.id), name: String(p.name || p.id), kind: String(p.kind || "?"),
    shape: p.shape ? String(p.shape) : null, strike_grade: grade(p.strike_grade), confidence_grade: grade(p.confidence_grade) }));
}

/** his called game pitches as projection rows; `left` counts what was left out and why */
export function projRowsOf(evs: Ev[], pitches: PitcherPitch[], hand?: string | null) {
  const res = pitchResolver(pitches as never[]);
  const rows: ProjRow[] = [], left = { not_pitchiq: 0, no_call: 0, no_count: 0, no_side: 0 };
  let pa = "", prevGame = "", ended = true;
  for (const e of pitchesOf(evs)) {
    const g = String(e.gameId ?? ""), c = countOf(e);
    // a new at-bat: another game, the last pitch ended one, or the count is back at 0-0. It is named by its first pitch
    // (the event id), so a pitch added elsewhere never renames it (and never changes his data version by itself)
    if (g !== prevGame || ended || (c && c.balls === 0 && c.strikes === 0)) pa = String(e.id ?? `${g}:${e.n ?? ""}:${e.seq ?? ""}`);
    prevGame = g; ended = !!e.paEnd;
    if (!c) { left.no_count++; continue; }
    if ((e as { source?: unknown }).source !== "engine") { left.not_pitchiq++; continue; }
    const aim = (e as { aim?: { intent?: unknown } }).aim;
    const intent = aim && typeof aim === "object" ? String(aim.intent ?? "") : "";
    if (!INTENTS.has(intent)) { left.no_call++; continue; }
    const sideLR = hitterSide(e, hand), ph = (e as { ph?: unknown }).ph === "L" || (e as { ph?: unknown }).ph === "R" ? (e as { ph?: string }).ph : hand;
    const ss = (e.sit as { same_side?: unknown } | null | undefined)?.same_side;
    const side = typeof ss === "boolean" ? (ss ? "same" : "opp") : sideLR && (ph === "L" || ph === "R") ? (sideLR === ph ? "same" : "opp") : null;
    if (!side) { left.no_side++; continue; }
    const r = RES_MAP[String(e.res)];
    if (!r) continue;   // pitchesOf keeps only real results; nothing else reaches here
    rows.push({ pa: `${g}#${pa}`, pitch_id: res(e).key, cnt: `${c.balls}-${c.strikes}`, side, intent, res: r });
  }
  return { rows, left };
}
