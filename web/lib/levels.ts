// The levels PitchIQ is sold for: high school and travel ball (Drew, Dec 23, 2026). The game app's engine calls only these
// two. Sign-up, game plans and the server actions offer and accept nothing else. The old college names stay in the
// display maps, so a team or a game saved before this still shows its level.
export const OFFERED_LEVELS = { hs: "High school", travel: "Travel ball" } as const;

export const levelOffered = (level: unknown): level is keyof typeof OFFERED_LEVELS => typeof level === "string" && Object.hasOwn(OFFERED_LEVELS, level);
