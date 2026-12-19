# A4a: where shape tags and arm slot live today, and the storage A4 proposes (Dec 19, 2026)

Read-only look. Nothing was changed to write this note. Engine db308edf…, bundle 09a3ab6a…, both unchanged.

## The answer first

- **The portal can already hand a tag to the engine, without touching a frozen file or the iPad app.** The pitcher's
  record (`public.pitchers.doc`) holds each pitch's `kind` and `shape`. The portal writes that record today: the arsenal
  editors (`web/app/app/me/[team]/actions.ts:51`, `web/app/app/t/[team]/actions.ts:74`, where a type change sets kind and
  shape) and an accepted upload proposal (`pc_proposal_decide` merges `{kind, shape, ivb, hb}` into the pitch,
  `supabase/migrations/20261115000000_v11_kinds.sql:9`). The iPad pulls the record on sync, and the app's adapter passes
  `pitches[].shape` straight into the engine (`app/engine_v14_adapter.js:128`).
- **So a hookup would change calls.** In the engine, a pitch's tag feeds three things: movement direction for contrast
  (`app/engine_v14.js:712-727`), the profile terms (`:867`, `:883`, the bundle's `profiles`) and the setups (`:859-861`,
  the previous pitch's tag through `:779-781`, and the starting spot at `:963-975`).
  Writing a perceived tag into the record would change that pitcher's calls. Ruling 6 says A4 must not change what the
  engine computes, and the loop's rules say a choice that changes a call goes to Drew.
- **What A4 does:** it stores the perceived shape and arm slot **in the portal only**, in tables of their own that
  nothing but the dashboard reads. It never writes the pitcher record. Each card still records the tag it maps to (so a
  hookup later needs no remapping), but the tag goes nowhere. Whether to hook it up is open question 1 for Drew.

## Where things live

| Thing | Where | Read by |
|---|---|---|
| Tags the bundle accepts | `app/engine_v14_bundle.json` `profiles[].tag`, per kind (below). The same list is in `private.pc_shape_ok` (v11_kinds migration) and `web/lib/docs.ts` PROFILE_LABEL | engine (profiles), portal checks |
| A pitch's tag | pitcher record `doc.pitches[].shape` (with `kind`, `type`, `ivb`, `hb`) | iPad app → adapter → engine (V1.4); V1.3 `app/engine.js` too |
| How the tag turns into a direction | `app/engine_v14.js` `MOVE` and `MOVE_TAG` (lines 706-708), not exported | engine only |
| Arm slot | pitcher record `doc.slot`, six choices (`web/lib/docs.ts:35` SLOTS, the same as the app's SLOT_OPTS): over the top, high three-quarter, three-quarter, low three-quarter, sidearm, submarine. The player sets it on his profile page | V1.3 engine only (`app/engine.js:398-401` typical movement when a pitch has no tag, `:421` release point, `:535`). The V1.4 engine never reads it |
| Uploads | `upload_pitches`: speed, up-down break, side break (arm side positive for both hands: the importer flips a file whose fastballs break negative, and uses the throwing hand when there are no fastballs, `web/lib/pc_import.js:155-160`), spin, release height `rel_height_ft`, release side | dashboard (A1/A2), shape and slot proposals |

**Tags the bundle accepts** (22 tags over six kinds, 21 different words: `drop` is both a sinker tag and a changeup tag;
198 profile rows):
FB rides, runs, cuts, straight · SI run, drop, two-seam · FC hard, big, ride · SL gyro, tight, sweeper, slurve ·
CB 12-6, sweeping, power, slow · CH fade, drop, split, firm.

**Does an upload override anything?** Only through a proposal a person accepts: an upload proposes a `shape`, `velo` or
`slot` value, and nothing changes the record until a player or coach accepts it (`20261110000000_uploads.sql:6`). The
dashboard's measured numbers (A2) come straight from `upload_pitches` and never touch the record.

## The prompt's example cards against the bundle

Every bundle tag gets a card. Two of the prompt's example cards have **no tag for that pitch's kind**, so they are cards
marked "words only, not used by the engine" (flagged): **fastball "sinking"** (an FB has no sink tag; a sinker is its own
kind, SI, where "sinking" maps to `drop`) and **curve "slurve"** (only a slider has `slurve`).

## Proposed storage (one local migration, `20261219000000_perceived_shape.sql`)

- `perceived_shapes`: one row per pitch: card, the kind and tag it maps to (blank for a words-only card), the break side
  (`arm`, `glove` or `none`, never left or right), an optional how much (a little, normal, a lot), who set it (player or
  coach) and when. The card's side comes from the engine's own direction table, so a lefty's sweeper and a righty's are
  the same row value (`glove`), mirrored only when words are drawn for a hitter's side.
- `perceived_slots`: one row per pitcher: the four picks (over the top, three-quarters, low three-quarters, sidearm). The
  record's own six-choice `slot` is left alone (it feeds the V1.3 engine).
- Writes only through functions, with the same permission as the dashboard's pitch-version marks (`pc_upload_ok`: the
  pitcher's own account, or a coach who reviews uploads; an active team; never a held minor). The card must belong to
  the pitch's own kind (through the engine's migration table, as proposals do). Flagged for Drew: ruling 7 says "a coach
  edits any pitcher on his team's roster"; the dashboard's existing rule lets in only coaches who review uploads (head
  and pitching coaches by default; pitch callers and viewers can read but not edit). That is stricter, never looser.
- Reads: the team's coaches and the pitcher's own account, and only for a pitcher still on the roster, never deleted at
  a parent's request and not a minor without consent (`pc_projection_ok`, A3c's rule). Rows leave with a child's data at
  the same three moments as uploads, versions and projections.
- Ruling 3: when his uploads carry release height, the slot line shows the measured release height and the pick is shown
  as superseded (decided in A4b/A4c; the pick itself stays stored).
- Fit notes need no storage: they are text in one file, chosen from the stored cards, the slot and his logged pitches.
