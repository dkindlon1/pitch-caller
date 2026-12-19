// Analytics A4d: fit notes, in words (Drew's seventh set, rulings 8 and 9). ALL NOTE TEXT LIVES IN THIS FILE, so it can
// be read and tested in one place (lib/fit_notes.test.ts reads every note: no digits or number words, none of the banned
// words, no grip or arm-slot advice, every note ends with the closing line).
//
// Drafted only from the pairings Drew named and their mirrors: a running fastball with a sweeper, a riding fastball with a
// 12-6 curve, over the top suits a curve, low three-quarters suits a slider. "Mirror" is read as the same pairing thrown
// by a lefty: the side a pitch breaks to is arm side or glove side for both hands, so a note that names a hitter's side
// has a right-handed and a left-handed text, each the other's mirror (decided by the loop, flagged).
//
// Borrowed, not measured: general baseball rules of thumb, never from his data. They describe and give a coach something
// to talk about; they never tell a pitcher to change a grip or an arm slot.
//
// When a note shows (ruling 8): only when he has every pitch it names and, for a slot note, an arm slot.
//   - A shape ("a running fastball", "a sweeper") counts from the pitch's tag in his record when the record has one
//     (A4f, Drew's eighth set, ruling 3: notes follow the record, lib/record_shape.ts fitShape), otherwise from a card he or
//     a coach picked. Logged pitches carry a kind, never a shape. Either way the pitch counts only when he has it: a
//     card was picked for it or it was logged (a record tag alone, often the default for its type, isn't enough).
//   - A kind ("a curve", "a slider") counts from a card of that kind or from logged pitches of it (games or uploads).
//   - The slot is his pick (a measured release height has no slot word, so a superseded pick still names the slot).
// Who sees them (ruling 9): coaches always; the pitcher and his parent only while the team's switch
// (programs.projected_players) is on; HS and travel teams only.
export const CLOSING = "General baseball rule of thumb, not from your data.";

type Need = { shape: string[] } | { kind: string };          // shape: any of these card ids; kind: any pitch of that kind
export type FitNote = { id: string; title: string; needs: Need[]; slot?: string; text: { R: string; L: string } };

const same = (t: string) => ({ R: t, L: t });

export const FIT_NOTES: FitNote[] = [
  {
    id: "run_fb_sweeper",
    title: "Running fastball and sweeper",
    needs: [{ shape: ["FB runs", "SI run"] }, { shape: ["SL sweeper"] }],
    text: {
      R: `A running fastball and a sweeper break in opposite directions: the fastball tends to run in on a right-handed hitter and the sweeper tends to sweep away from him. Out of the same look, the pair could give a hitter very different paths to cover. ${CLOSING}`,
      L: `A running fastball and a sweeper break in opposite directions: the fastball tends to run in on a left-handed hitter and the sweeper tends to sweep away from him. Out of the same look, the pair could give a hitter very different paths to cover. ${CLOSING}`,
    },
  },
  {
    id: "ride_fb_12_6",
    title: "Riding fastball and straight-down curve",
    needs: [{ shape: ["FB rides"] }, { shape: ["CB 12-6"] }],
    text: same(`A riding fastball and a curve that drops straight down often work as a pair: the fastball tends to stay up and the curve tends to fall, so a hitter could be looking at both the top and the bottom of the zone. A coach could talk about which pitch sets up the other. ${CLOSING}`),
  },
  {
    id: "over_top_curve",
    title: "Over the top and a curve",
    needs: [{ kind: "CB" }],
    slot: "over the top",
    text: same(`An over-the-top arm slot often suits a curve: the high release tends to help a curve break from top to bottom. ${CLOSING}`),
  },
  {
    id: "low_34_slider",
    title: "Low three-quarters and a slider",
    needs: [{ kind: "SL" }],
    slot: "low three-quarters",
    text: {
      R: `A low three-quarters arm slot often suits a slider: the lower release tends to help a slider break across the zone, away from a right-handed hitter. ${CLOSING}`,
      L: `A low three-quarters arm slot often suits a slider: the lower release tends to help a slider break across the zone, away from a left-handed hitter. ${CLOSING}`,
    },
  },
];

/** card: the shape a note reads (record first, then his card: record_shape.ts fitShape); said: a card was picked for it;
 *  logged: thrown in a game or an upload */
export type FitPitch = { kind: string; card: string | null; logged: boolean; said: boolean };
/** the notes that apply to him: he has every pitch a note names and, for a slot note, that arm slot */
export function fitNotes(pitches: FitPitch[], slot: string | null, hand: string | null | undefined): { id: string; title: string; text: string }[] {
  const has = (n: Need) => ("shape" in n ? pitches.some((p) => (p.said || p.logged) && p.card !== null && n.shape.includes(p.card)) : pitches.some((p) => p.kind === n.kind && (p.logged || p.said)));
  const h = hand === "L" ? "L" : "R";
  return FIT_NOTES.filter((n) => n.needs.every(has) && (!n.slot || n.slot === slot)).map((n) => ({ id: n.id, title: n.title, text: n.text[h] }));
}

/** ruling 9: who sees fit notes. Coaches always; the pitcher (or his parent) only with the team switch on; HS and travel only. */
export const fitVisible = (level: string | null | undefined, asPlayer: boolean, playersSee: boolean, active: boolean) =>
  active && (level === "hs" || level === "travel") && (!asPlayer || playersSee);
