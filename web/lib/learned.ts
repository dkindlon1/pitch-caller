// What the engine learned about a pitcher, out of the record the game app saves (app/roster.js runLearn): one per
// pitcher, id "v2:<pitcher>", the fitted values under "profile". Only what the pages show: how many pitches and games,
// what was entered, the engine's read and the expected strikes. A player gets the same shape from pc_my_learned.
export type LearnedPitch = { n?: number; games?: number; entered?: Record<string, number>; talent?: Record<string, number>; strike_rate?: number };
export type Learned = { at?: number; learner?: string; pitches?: Record<string, LearnedPitch> } | null;

export const learnedId = (pitcher: string) => `v2:${pitcher}`;
const KEEP = ["n", "games", "entered", "talent", "strike_rate"] as const;

export function learnedOf(doc: unknown): Learned {
  const d = doc as { at?: number; served?: { learner?: string }; profile?: { at?: number; pitches?: Record<string, Record<string, unknown>> } } | null;
  if (!d || !d.profile || !d.profile.pitches) return null;
  const pitches = Object.fromEntries(Object.entries(d.profile.pitches).filter(([, v]) => v && typeof v === "object")
    .map(([k, v]) => [k, Object.fromEntries(KEEP.filter((f) => v[f] !== undefined).map((f) => [f, v[f]])) as LearnedPitch]));
  return { at: d.profile.at ?? d.at, learner: d.served?.learner, pitches };
}
