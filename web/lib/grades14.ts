// V1.4 (round 2, job HP; Drew, Dec 12, answer 3): strike grade and confidence, 1 to 10 per pitch, in the portal's
// arsenal forms. The same rules as the iPad (app/v14_game.js; grades14.test.ts checks them against it):
//   - a blank box suggests twice the 1-5 box (strike from Command, confidence from Stuff), 6 when that box is blank too;
//   - a strike grade counts only once a coach confirms it, by ticking Confirmed (blank boxes then take the suggestion)
//     or by typing his own number;
//   - a player can change both numbers; a strike grade he changes waits for his coach again (Drew, Dec 12, answer 1:
//     "the coach confirms").
// Only for the levels the V1.4 calls are built for (high school and travel ball); other levels keep the fields untouched.
import type { Pitch } from "./docs.ts";

export const V14_LEVELS = ["hs", "travel"];
export const v14Level = (level: string | null | undefined) => V14_LEVELS.includes(level || "");

type Grades = Pick<Pitch, "grade" | "command"> & Partial<Pick<Pitch, "strike_grade" | "confidence_grade" | "strike_confirmed">>;
export type Boxes = { strike_grade: number | ""; confidence_grade: number | ""; strike_confirmed: boolean };

// a 1-10 grade as the app keeps it: a whole number 1 to 10, else blank (app/v14_data.js cleanGrade)
export function cleanGrade10(v: unknown): number | "" {
  if (v === "" || v === null || v === undefined) return "";
  const n = Math.round(Number(v));
  return Number.isFinite(Number(v)) && n >= 1 && n <= 10 ? n : "";
}
const graded5 = (v: unknown) => v !== "" && v !== null && v !== undefined && Number.isFinite(+v!) && +v! >= 1 && +v! <= 5;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

// the suggestion a blank box shows (app/v14_game.js prefill)
export function suggest14(d: Grades): { strike: number; confidence: number } {
  return { strike: graded5(d.command) ? clamp(Math.round(2 * +d.command), 1, 10) : 6,
    confidence: graded5(d.grade) ? clamp(Math.round(2 * +d.grade), 1, 10) : 6 };
}
// the pitch counts for a V1.4 game (app/v14_game.js confirmed)
export const confirmed14 = (d: Partial<Boxes> | null | undefined) => !!d && d.strike_confirmed === true && cleanGrade10(d.strike_grade) !== "";

// what was typed in a box: blank clears it; a number outside 1 to 10 or junk keeps what was there
const typed = (raw: string, was: number | "") => (raw.trim() === "" ? "" : cleanGrade10(raw) === "" ? was : cleanGrade10(raw));

// A coach saves the form. d: the stored pitch with this form's Stuff and Command already applied (the suggestion follows
// them). ok: the Confirmed box. A strike grade he types himself (a number different from the stored one) is confirmed
// by typing it, as on the iPad; unticking Confirmed with the number unchanged takes the confirmation away.
export function coachBoxes(d: Grades, raw: { strike: string; confidence: string; ok: boolean }): Boxes {
  const was = cleanGrade10(d.strike_grade), wasC = cleanGrade10(d.confidence_grade), sg = suggest14(d);
  let s = typed(raw.strike, was), c = typed(raw.confidence, wasC);
  const own = s !== "" && s !== was;
  // a new tick (the pitch wasn't confirmed) fills blank boxes with the suggestion, as the iPad's Confirm does; the box
  // already ticked on a confirmed pitch fills nothing, so a save for something else never writes a confidence he left
  // blank, and he can clear one
  if (raw.ok && !confirmed14(d)) { if (s === "") s = sg.strike; if (c === "") c = sg.confidence; }
  return { strike_grade: s, confidence_grade: c, strike_confirmed: s !== "" && (raw.ok || own) };
}

// Each arsenal row carries its pitch's id (pid_<row>). A save matches every row to its pitch by that id, so a pitch the
// iPad removed or added while the page was open never takes another row's name, type, grades or In use; a pitch with
// no row on the form is saved as it is. The form says it matches by id (rows14=id, sent even with no rows); a form
// without that (a page opened before this build) keeps matching by row.
// A pitch with no id, or with an id another pitch also has (the iPad's Setup can add a pitch with no id), can't be
// matched to its row (every copy of a shared id, the first included): the page shows its row locked, and a save keeps it
// exactly as it is. The portal never gives it an id: the iPad's learner keeps such a pitch's learned values and the
// coach's Accept / Keep mine answers under its name, and a new id would cut them off. It is edited on the iPad.
export const idOk = (pitches: { id?: string }[], idx: number) => { const id = pitches[idx] && pitches[idx].id; return !!id && pitches.filter((x) => x && x.id === id).length === 1; };

export function rowOf(f: { has(k: string): boolean; get(k: string): unknown }): ((id: string, row: number) => number | undefined) {
  if (f.get("rows14") !== "id") return (_id, row) => row;
  const at = new Map<string, number>();
  for (let j = 0; f.has(`pid_${j}`); j++) { const id = f.get(`pid_${j}`); if (typeof id === "string" && id && !at.has(id)) at.set(id, j); }
  return (id) => at.get(id);
}

// The form's boxes are keyed by the pitch's id, not its row (a pitch removed or added on the iPad while the page was open
// would otherwise move numbers and a Confirmed tick onto another pitch), and each row carries what the page showed. If
// the stored pitch no longer matches that (someone saved it elsewhere since), this form's boxes for it are not used: the
// newer values stay and the page asks to check them.
export const box14 = (id: string) => ({ strike: `strike@${id}`, confidence: `confidence@${id}`, ok: `sok@${id}`, shown: `shown14@${id}` });
export const shown14 = (d: Partial<Boxes> | null | undefined) =>
  `${cleanGrade10(d && d.strike_grade)}|${cleanGrade10(d && d.confidence_grade)}|${confirmed14(d) ? 1 : 0}`;
type Form = { has(k: string): boolean; get(k: string): unknown };
const val = (f: Form, k: string) => { const v = f.get(k); return typeof v === "string" ? v.trim() : ""; };
// stored: the pitch as stored now (what the page's stamp is compared with); n: the pitch with this form's other boxes
// applied. Returns the pitch to save and whether its boxes were left alone because they changed elsewhere.
export function formBoxes(f: Form, stored: Pitch, n: Pitch, who: "coach" | "player"): { pitch: Pitch; stale: boolean } {
  const k = box14(stored.id);
  if (!f.has(k.shown) || !f.has(k.strike)) return { pitch: n, stale: false };
  if (val(f, k.shown) !== shown14(stored)) return { pitch: n, stale: true };
  const raw = { strike: val(f, k.strike), confidence: val(f, k.confidence) };
  return { pitch: { ...n, ...(who === "coach" ? coachBoxes(n, { ...raw, ok: f.get(k.ok) === "on" }) : playerBoxes(n, raw)) }, stale: false };
}

// A player saves his form: his numbers stand; a strike grade he changed (or cleared) waits for his coach again, an
// unchanged one keeps its confirmation.
export function playerBoxes(d: Grades, raw: { strike: string; confidence: string }): Boxes {
  const was = cleanGrade10(d.strike_grade), wasC = cleanGrade10(d.confidence_grade);
  const s = typed(raw.strike, was), c = typed(raw.confidence, wasC);
  return { strike_grade: s, confidence_grade: c, strike_confirmed: s === was && confirmed14(d) };
}
