// Analytics A4 (Drew's seventh set, Dec 18): perceived shape cards, the four arm slot picks, and "how much". Words only:
// nothing here carries a movement number (ruling 1).
//
// The cards come from the tags the frozen bundle accepts (ruling 2): one card per tag of each pitch kind, 22 in all
// (app/engine_v14_bundle.json profiles[].tag; v14/analytics/a4/check_cards.mjs reads the bundle itself and checks every
// card against it). Two of the prompt's example cards have no tag for that kind, so they are cards marked "words only,
// not used by the engine" (flagged for Drew): a fastball that sinks (a sinker is its own kind, SI, where "sinking" is
// the tag `drop`) and a curve called a slurve (only a slider has `slurve`).
//
// Portal only (ruling 6, docs/NOTE_analytics_A4a_shape_2026-12-19.md): a card records the tag it maps to, but nothing
// hands that tag to the pitcher record, the game app or the engine.
//
// `side` (ruling 4): where the pitch breaks, as arm side, glove side or none, never left or right. It is the engine's own
// direction for that kind and tag (app/engine_v14.js MOVE and MOVE_TAG; check_cards.mjs reads them from the engine's
// text). A lefty's sweeper and a righty's are the same card with the same side, and the words for it (sideWords) are
// the same too: they name "a same-handed hitter", never a hand (merge pass, Drew's ninth set, ruling 2).
//
// The same list is in the database (supabase/migrations/20261219000000_perceived_shape.sql, private.pc_shape_cards);
// shape_cards.test.ts checks the two are the same, card for card.
export type Kind6 = "FB" | "SI" | "FC" | "SL" | "CB" | "CH";
export type Side = "arm" | "glove" | "none";
export type Card = { id: string; kind: Kind6; word: string; tag: string | null; side: Side; help: string };

const c = (kind: Kind6, tag: string, word: string, side: Side, help: string): Card => ({ id: `${kind} ${tag}`, kind, word, tag, side, help });
const w = (kind: Kind6, word: string, side: Side, help: string): Card => ({ id: `${kind} words:${word}`, kind, word, tag: null, side, help });

export const CARDS: Card[] = [
  c("FB", "rides", "riding", "arm", "stays up, with a little run to the arm side"),
  c("FB", "runs", "running", "arm", "rides and runs to the arm side"),
  c("FB", "cuts", "cutting", "glove", "cuts a little to the glove side"),
  c("FB", "straight", "straight", "none", "little movement either way"),
  w("FB", "sinking", "arm", "sinks and runs to the arm side"),
  c("SI", "run", "running", "arm", "heavy run to the arm side"),
  c("SI", "drop", "sinking", "arm", "heavy sink"),
  c("SI", "two-seam", "two-seam", "arm", "runs to the arm side and holds up a little"),
  c("FC", "hard", "hard", "glove", "short, firm cut"),
  c("FC", "big", "big", "glove", "bigger cut with some drop"),
  c("FC", "ride", "riding", "glove", "cuts and stays up"),
  c("SL", "gyro", "gyro", "none", "little sweep, drops"),
  c("SL", "tight", "tight", "glove", "short, tight break"),
  c("SL", "sweeper", "sweeper", "glove", "sweeps across to the glove side"),
  c("SL", "slurve", "slurve", "glove", "sweeps and drops"),
  c("CB", "12-6", "12-6", "none", "drops straight down"),
  c("CB", "sweeping", "sweeping", "glove", "breaks across and down"),
  c("CB", "power", "power", "glove", "hard, sharp break"),
  c("CB", "slow", "slow", "glove", "slow and loopy"),
  w("CB", "slurve", "glove", "sweeps across and drops"),
  c("CH", "fade", "fade", "arm", "fades to the arm side"),
  c("CH", "drop", "drop", "arm", "drops"),
  c("CH", "split", "split", "arm", "tumbles down"),
  c("CH", "firm", "firm", "arm", "little speed off the fastball"),
];

export const KIND_NAME: Record<Kind6, string> = { FB: "fastball", SI: "sinker", FC: "cutter", SL: "slider", CB: "curveball", CH: "changeup" };
export const HOW_MUCH = ["a little", "normal", "a lot"] as const;
export type HowMuch = (typeof HOW_MUCH)[number];
/** Ruling 3: the four picks (the pitcher record's own six-choice slot, read by the V1.3 engine, is a different field) */
export const SLOTS4 = ["over the top", "three-quarters", "low three-quarters", "sidearm"] as const;
export type Slot4 = (typeof SLOTS4)[number];

export const cardsFor = (kind: string) => CARDS.filter((x) => x.kind === kind);
export const cardById = (id: string | null | undefined) => CARDS.find((x) => x.id === id) || null;
export const wordsOnly = (card: Card) => card.tag === null;
export const WORDS_ONLY_LABEL = "words only, not used by the engine";

/** where it breaks, in words: arm and glove side are stored, and the hitter is "a same-handed hitter", so one text is
 *  right for a lefty and a righty (merge pass, Drew's ninth set, ruling 2, as fit notes 1 and 4 say it).
 *  me: on his own screen it is "your" arm side (A4e review 1) */
export function sideWords(side: Side, me = false): string {
  if (side === "none") return "little side-to-side movement";
  const his = me ? "your" : "his";
  return side === "arm" ? `toward ${his} arm side (in on a same-handed hitter)` : `toward ${his} glove side (away from a same-handed hitter)`;
}
