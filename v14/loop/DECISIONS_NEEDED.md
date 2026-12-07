# Questions for Drew

Order: what each blocks. Recommendations are the loop's own, not rulings.

## Job A (10c part 2, base refit) - PARKED at the planning step, nothing was run

The draft prompt is docs/PROMPT_v14_desktop_job10c2_2026-12-07.md. It is written for the recommended option in
each question and marks each spot. No data was read and no number was produced.

### A1. When the bundle is rebuilt on the refit table, does only the base table change, or is everything that was measured against the old table measured again?
- Option 1, base table only. k, the pieces, the grade slopes, the hitter-group ball ratios and strike_rate stay
  as built on the pooled table. Calls move only through the 36 off-speed cells (3 kinds x 12 counts).
- Option 2, measure those again on the refit table. Every hitter group's ball ratio would drop a little, on
  fastballs too; k and the grade slopes may move. More calls change and they are harder to trace. It needs new
  choices (a refit inside each cross-fit fold) and may trip the build's own stop rule.
- Evidence: the pooled table (fit_A) feeds k and the pieces at v14/bundle/build.py:89-94, the grades at
  :137-138 and the group ratios at :489; the stop rule is at v14/bundle/build.py:938. Your text says "the
  fastball cell is unchanged" and "rebuild the bundle"; the loop's limit says one change per job.
- Recommendation (the loop's): option 1. It is the one change you described, and option 2 would let part of
  the selection effect back in through the hitter ratios.

### A2. In the forecast check, how is "how much worse the corrected table should forecast" worked out?
Already settled by existing code: out of season = job 1's two season splits (v14/job1/run.py:26); the table
alone is scored (:154); the score is log loss (:268); the standard error is job 10a's game-clustered one
(v14/job10a/run.py:74); each split is judged alone, as job 1's rule does (v14/job1/run.py:438-442).
Not settled: the prediction formula.
- Option 1: the exact expected extra log loss: over the off-speed cells, pitches x sum of p ln(p/q), divided by
  all pitches, where p is the pooled cell and q the refit cell, both from the fit season.
- Option 2: the squared-shift shortcut, sum of (q-p)^2 / (2p). Nearly the same number.
- Also: weigh cells by fit-season pitch counts (nothing from the scored season is read before predicting) or by
  scored-season counts; and does "2 standard errors" mean the real gap's error only, or the prediction's too.
- None of these changes a call. They change only whether the check passes.
- Recommendation (the loop's): option 1, fit-season counts, standard error of the real gap only.

### A3. In the forecast check, what if a one-season cell comes out at or below zero?
This can only happen inside the forecast check (half the data). The two-season table that goes in the bundle
is not expected to have one: its smallest cell is 3-0 curveball hit-by-pitch, about 0.004 with a standard
error near 0.0036 (worked out from v14/REPORT_job10c1.md). Log loss cannot score a zero or negative chance.
- Option 1: park when it happens.
- Option 2: leave that cell's pitches out of both the prediction and the scored gap, and list them.
- Option 3: a floor. The no-floors limit forbids it.
- No option changes a call.
- Recommendation (the loop's): option 2, ruled now, so the job does not stop on a 3-0 hit-by-pitch cell.

### For your eyes, not a question
- The refit off-speed cells lose the 5-pseudo-pitch pull the pooled cells have. The 3-0 slider cell would rest
  on 383 pitchers and 416 sliders; 3-0 change-up on 534 pitchers. "One method at every count" covers this; the
  report will show those cells.
- Rows 9 and 13 are both "Curveball, strike" today. The 3-2 curve cell's ball chance would go from 0.369 to
  0.396 (job 10c part 1's numbers), so these are the rows most likely to move.

## Job B (10d, engine fixes) - PARKED at the planning step, no engine code changed

The draft prompt is docs/PROMPT_v14_desktop_job10d_2026-12-07.md, written for the recommended option in each
question and marked [B1], [B2], [B3]. The brake, the three cuts and the typo need no ruling and are ready to
build. This job blocks nothing in the bundle, but job C's numbers (below) are measured without these fixes
until it lands.

### B1. When nobody gave the pitch a spot, where does a call's "own aim" come from?
Today the only reason an uncoached fastball strike is aimed up or in is the setup start itself (contract 4.3
step 3, lines 299-309; engine app/engine_v14.js:903-927). That is circular with "starts only if its aim fits".
- Option A: the aim is only the intent, a coach spot or a door. The starting-spot step is removed. The engine
  never aims a pitch up or in to start a setup.
- Option B: keep revision 16's starting spot (only when his shapes point one way). The call starts a setup
  only if the spot it ends up with fits.
- What changes: nothing for untagged pitchers. For tagged pitchers (say a riding fastball with a 12-6 curve),
  B still gives "Fastball, spot up" with the setup 1 label; A gives no spot and no setup 1 or 2 start.
- Evidence: contract 4.3 step 3 is your revision 16 ruling and the cut list does not name it; engine
  :876-889, :1149-1167.
- Recommendation (the loop's): B. A would delete a standing ruling the new rulings do not mention.

### B2. With one label sentence, which sentence wins when a call does two things?
- Option 1: finishes a setup, missed pitch, starts a setup, door (the draw's order, door last).
- Option 2: door, finishes, missed pitch, starts.
- Option 3: finishes, starts, door, missed pitch (the old joined order, first one present).
- What changes: no call, only the label. Row 38 shows the setup 4 finish sentence under all three. Rows 41 and
  42 show the door sentence under option 2 and the finish sentence under 1 and 3. Under option 1 the door
  sentence would rarely appear.
- Evidence: three existing orders disagree: label order in contract 6.1a (lines 448-454), pool order in 4.2
  step 4 (278-284), spot order in 4.3 (295-310); engine :1172-1176.
- Recommendation (the loop's): option 2. The door sets where the pitch goes, and the reason line already says
  the call finishes a setup.

### B3. Setup 1's strike finish says "low in the zone". What should it say when the call's spot is not down?
This happens at 2-0, 3-0 and 3-1 (no engine spot), with a coach spot, or when a door sets the spot.
- Option a: keep the sentence as it is.
- Option b: use job 9's sentence with no height ("Finishes the setup: fastball up, now the off-speed pitch for
  a strike.", label table in v14/REPORT_job9.md) when the spot is not down.
- Option c: show no finish sentence for that call.
- What changes: label only; none of the 42 read-through rows.
- Evidence: FINISH_WORDS.s1_base_strike at engine :640; test 32 has a 3-1 curveball strike with no spot that
  finishes setup 1.
- Recommendation (the loop's): b. "Low in the zone" at 3-1 says something the call does not do, and b needs no
  new wording.

### For your eyes, not questions (from the planner's rough preview outside the repo; not results)
- "Starts only if its aim fits" changed no call in the 42 rows. Every arsenal there has a changeup, so the
  fastball strike still starts setup 3 (fastball, then changeup), which has no aim. Rows 1, 11, 17, 18, 26, 27,
  29, 30, 37 still narrow to the fastball; only the label changes, to "Good setup pitch: sets up the changeup
  next."
- The pro spot table has never given a spot (0 of its 60 cells clear its bar; test 11 reports "0 with a
  pro-data spot"). Cutting it should change no spot. Chase calls still say spot_source "pro data"
  (engine :1152); that is not the table and is left alone.
- The brake roughly halves how often the missed-pitch group decides (11,407 to about 5,788 of 16,905 random
  situations in the preview).
- The planner read "cut" as "the engine stops reading it": the bundle keeps the fields, and the output fields
  why.setup.location, explain start_runs / start_value and "spot" in why.borrowed go away. Say if you read it
  differently.
