# Questions for Drew

**Round 2 (Dec 7, about 17:10): Drew answered A1-A3, B1-B3, C1, D1-D5, E1, F1-F2. All are CLOSED; the answers are in RULINGS.md. The entries below are kept as the record. New open questions, if any, are added at the end under "Round 2".**

Order: what each blocks. Recommendations are the loop's own, not rulings.

## Job A (10c part 2, base refit) - PARKED at the planning step, nothing was run

The draft prompt is docs/PROMPT_v14_desktop_job10c2_2026-12-07.md. It is written for the recommended option in
each question and marks each spot. No data was read and no number was produced.

### A1. [CLOSED - ruled Dec 7 17:10] When the bundle is rebuilt on the refit table, does only the base table change, or is everything that was measured against the old table measured again?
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

### A2. [CLOSED - ruled Dec 7 17:10] In the forecast check, how is "how much worse the corrected table should forecast" worked out?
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

### A3. [CLOSED - ruled Dec 7 17:10] In the forecast check, what if a one-season cell comes out at or below zero?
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

### B1. [CLOSED - ruled Dec 7 17:10] When nobody gave the pitch a spot, where does a call's "own aim" come from?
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

### B2. [CLOSED - ruled Dec 7 17:10] With one label sentence, which sentence wins when a call does two things?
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

### B3. [CLOSED - ruled Dec 7 17:10] Setup 1's strike finish says "low in the zone". What should it say when the call's spot is not down?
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

## Job C (10e, measuring) - DONE at da14e1e1; the filter question is PARKED for you

### C1. [CLOSED - ruled Dec 7 17:10] Should setups keep narrowing the draw among close calls (the filter), or only label calls and move chances?
Numbers are from v14/job10e/pre10d_prerefit/tables.md (report: v14/REPORT_job10e.md section 8). They are for the
engine BEFORE job 10d's fixes (no missed-pitch brake, no "aim fits" test, starting weight still in) and the bundle
BEFORE the refit. Each cell is plain situations / real 2022-23 game situations. Four fresh reviewers recomputed them.
- Option (a): the filter stays (today's engine; your standing ruling). Changes nothing.
- Option (b): the filter is off. Setups no longer narrow the draw; labels, spots and measured chance changes stay;
  the missed-pitch group still narrows.

| | (a) on | (b) off |
|---|---|---|
| Guesser who knows count and last pitch (scout's table), all pitches | 77.8% / 73.1% | 75.4% / 72.8% |
| Same guesser, learning in the game | 75.4% / 68.6% | 72.5% / 67.9% |
| Same guesser, first pitch of an at-bat only | 81.8% / 78.3% | 62.9% / 59.9% |
| Same guesser, pitch 2 of an at-bat onward | 76.3% / 71.2% | 79.9% / 77.3% |
| All calls: only one pitch kind can come out | 89.5% / 87.6% | 66.4% / 63.9% |
| 3-2: only one call can come out (a single sure pitch) | 82.8% / 77.0% | 75.0% / 71.1% |
| 3-2: only one pitch kind can come out | 93.8% / 91.2% | 86.5% / 86.0% |
| 3-2: one kind before any narrowing | 76.0% / 74.0% | 75.4% / 73.8% |
| Fastball share of calls | 52.8% / 47.0% | 43.6% / 39.0% |

- What (b) changes in the calls: pitch or intent changes in 16.5% / 19.9% of calls (same state, same seed). Read-through
  rows 15, 31, 33, 34, 35, 36, 39, 40, 41 change (v14/READTHROUGH_job10e.md shows both calls in every row).
- How to read it: with the filter on he is easier to guess on the first pitch of an at-bat; from pitch 2 on, a guesser
  who uses the last pitch finds him easier with the filter off. A count-only guesser in plain situations goes the other
  way from pitch 2 (72.7% on, 70.4% off). The numbers do not point one way.
- Evidence: the filter is app/engine_v14.js:1133-1139; contract 4.2 step 4 (docs/SPEC_v14_output_contract.md:278-284);
  the missed-pitch count with no brake yet is app/engine_v14.js:426.
- Recommendation (the loop's): keep (a) for now and rule after job 10d lands and these scripts are re-run. The brake
  bears directly on (b), where the missed-pitch group is the only one left narrowing.

### Rows for you to grade (reviewers' remarks are proposed only)
- Row 13 (3-2, bases loaded, 2 outs, tie 7th): with a made at-bat log the call is the changeup for a strike, the only
  close call; the changeup has landed 2 of 4 today, the fastball 11 of 19. Three reviewers proposed "doubtful / look".
- Row 31 (3-0, winning run on third, 0 outs, bottom 7th): the filter makes it a 100% changeup strike ("finishes
  fastball, now the changeup"), not a mix. Filter off gives the curveball. Proposed "doubtful".
- Row 15: with the filter on, finishing a setup outranks going back to the missed slider, so the row no longer shows
  what its title tests. Call proposed fine.
- Labels that do not fit their call (job 10d's matter): row 28 ("second off-speed in a row" on a third slider), row 41
  ("fastball high in the zone" on a sinker in), row 26 and ten more rows ("fastball in" with no such spot).

### Measuring choices the loop made, not you (say if you want any changed)
At-bat logs for rows 2-32 are engine-made (first seeded try reaching the count; you can ask for hand-written ones);
nine read-through pitchers, all right-handed; hitters carry no grades; two kinds of game (plain, and real 2022-23
situations); the guesser's back-off order and tie-break; sample sizes and seeds. Full list: v14/REPORT_job10e.md
section 3.

## Job D (tag pooling, "job 10f") - PARKED at the planning step, bundle untouched

The draft prompt is docs/PROMPT_v14_desktop_job10f_2026-12-07.md, written for the recommended option in each
question and marked [D1] to [D5]. All five change bundle numbers. Their effect on calls could not be sized without
reading the term values, which the planner was told not to read before the method is fixed. Only pitchers with shape
tags on both the pitch before and the call are touched in any option; of the 42 read-through rows only 34, 36, 41 and
42 can change.

### D1. [CLOSED - ruled Dec 7 17:10] Does the measured pull go on top of the count pull that is already there, or replace it for tag pairs?
Every setup term is already pulled toward "no effect" by n / (n + k); for a tag pair that already means "toward its
kind pair", by an amount borrowed from the HS base fit (v14/bundle/setups.py:154-155; contract line 400).
- Option a, keep it: pool first, then the same count pull. No tag pair can end larger than today, but the total pull
  is stronger than the measured amount.
- Option b, replace it for tag pairs: the pull is exactly the measured one ("measured, not chosen"). Thin pairs with
  a small error could end larger than today.
- Recommendation (the loop's): a. Smallest change, and no tag pair can grow while you are away.

### D2. [CLOSED - ruled Dec 7 17:10] Is the spread measured once across all tag pairs, or inside each kind pair?
- Option a, across all: six spreads (one per measured number), from about 370 terms each.
- Option b, inside each kind pair: 30 groups of 8 to 16 usable terms. Many spreads would come out at or below zero
  by chance; then those pairs either collapse fully onto the kind pair (b1) or fall back to the all-pairs spread (b2).
- What changes: under b some kind pairs' tag pairs lose all their own size while neighbours keep nearly all of it.
- Evidence: the grade slopes do b2 (v14/bundle/build.py:113-131, fallback :161-168), but that was your ruling for
  grades, with tens of thousands of pitchers per group. The floor at zero is existing code (build.py:130).
- Recommendation (the loop's): a.

### D3. [CLOSED - ruled Dec 7 17:10] What happens to the 103 tag pairs whose kinds have no setup 6 kind pair?
These are fastball-kind to fastball-kind (FB, SI, FC to each other) and fastball-kind to changeup; setups 5 and 3
cover those kinds (v14/job8/run.py:430, :435-443).
- Option a: pool them the same way, toward zero on top of the setup 5 or setup 3 term, inside the same spread.
- Option b: leave them as today (a quarter of the tag pairs, many thin, stay unpooled).
- Option c: pool them with a spread of their own.
- Recommendation (the loop's): a.

### D4. [CLOSED - ruled Dec 7 17:10] Is the kind pair taken as it is in the bundle, or measured again?
- Option a, as it is: each tag pair's own numbers are pulled toward zero and the spread is measured around zero. The
  21 kind-pair rows do not change.
- Option b: centre each kind pair's tag pairs on their own average. Tagged pitchers would then get the kind pair plus
  an average tag effect, which is no longer "their kind pair".
- Option c: refit job 8 with pooling built in: a new measurement, hours of compute, more than "a bundle change".
- Evidence: the fit puts the tag column on top of the kind column (v14/job8/run.py:506-509); the engine multiplies
  the two (app/engine_v14.js:811-815, :829-833).
- Recommendation (the loop's): a.

### D5. [CLOSED - ruled Dec 7 17:10] What happens to a tag-pair number that sits at the fit's plus-or-minus 5 wall?
12 tag pairs have 1 to 3 such numbers; job 8 says their error is "not meaningful" (v14/job8/report.py:96).
- Option a: leave that number out of the spread measure and pool it fully (to zero).
- Option b: leave it as today (held back only by the count pull).
- Option c: use the reported error in the formula like any other.
- What changes: only calls for the few tag combinations involved.
- Recommendation (the loop's): a.

### For your eyes
- The planner settled without asking (say if you disagree): the six numbers per term are pooled each on its own with
  its own error; weights are the term's pitch count; errors are job 8's (your Dec 6 ruling); only setup 6 tag pairs
  are touched; no bundle layout or engine change; the contract gets one paragraph with no revision bump.
- The planner saw three tag-pair values by accident while reading the head of job 8's table (FB rides to SI run, SI
  drop, SI two-seam). It says they shaped no choice. No pass rule in this job judges those values.

## Job F (hitter grades, "job 10h") - PARKED at the planning step, nothing changed

Eye is already in the engine, the bundle and the tests, exactly as contract 2.1a is written, and has been since
job 3. Grade 4-5 uses the lineup group that takes the most balls, 1-2 the group that takes the fewest, 3 or blank
keeps his own lineup group; ball and hit-by-pitch chances come from that group (app/engine_v14.js:356-360, :462-463;
v14/bundle/build.py:503-509; contract lines 85-93; test 18). The manager checked those lines. So "Eye is used" needs
no build. But two of your sentences pull apart, and you said to park any other choice.

The draft prompt is docs/PROMPT_v14_desktop_job10h_2026-12-07.md. It is written for option A below (sign the text,
add tests that pin Eye, show what Eye does on the 42 rows; no engine or bundle change) and marks [F1] and [F2].

### F1. [CLOSED - ruled Dec 7 17:10] Does "the measured HS spread between hitters sets its size" mean the gap between lineup groups that is in the bundle today, or a new spread between single hitters?
- Option A, "2.1a as written": the size is the measured gap between the top (spots 1-2), heart (3-5) and bottom (6+)
  groups. No call changes against today. Job 2 printed the ball ratios as top 1.018, heart 0.995, bottom 0.994
  (v14/REPORT_job2.md:473-475): Eye 5 raises a 3-9 hitter's ball chance by about 2.3% of itself, roughly one point.
  Eye 5 does nothing for a 1-2 hitter, Eye 1 nothing for a 6+ hitter and almost nothing for a 3-5 hitter. Grades 4
  and 5 act the same; so do 1 and 2.
- Option B, a new between-hitter spread: the spread function used today only for pitcher grades
  (v14/bundle/build.py:113-131) run on hitter-seasons for ball and hit-by-pitch, with a slope per grade point. 4 and
  5 would differ and Eye would act at every lineup spot; the size is not known until measured. It needs new bundle
  fields, an engine change and a full rebuild, and it is not "2.1a as written". It opens more choices: the size of
  one grade point (F2); on top of his lineup group or instead of it; whether Contact and Power move the same way;
  whether hit-by-pitch gets its own spread; what happens if a spread comes out at zero.
- Recommendation (the loop's): A now, since it is what you signed and it cannot move a call. If you want B, first a
  measuring-only job that puts the between-hitter spread beside the group gap, then you rule.

### F2. [CLOSED - ruled Dec 7 17:10] How does "MLB and college define what a grade means" become a number or a definition?
Nothing in V1.4 does this yet. The only related material is V1.3's (docs/LEARNING_SPEC.md:482-484: 3 = the level's
average, one grade point = one standard deviation). The V1.4 contract says 3 = not graded.
- Options: (a) words only, as help text for the coach in the app hookup, no number in the engine; (b) V1.3's
  convention; (c) the V1.4 pitcher-grade convention (one point = half the spread, contract 3.3) moved to 1-5;
  (d) grade bands from MLB / college hitter tables, which do not exist in the repo.
- What changes: nothing under F1 option A (a group has no slope). Under F1 option B it sets how far each grade point
  moves his ball chance.
- Recommendation (the loop's): rule with F1. If F1 is A, (a) is enough.

### For your eyes
- Eye's size today is small and the two lower groups are a near tie (0.994 against 0.995), so which group is
  "eye_low" rests on a hair.
- The eye groups are named by balls only. Nobody has checked whether the group that takes the most balls is also hit
  by pitches more. If it is not, Eye 5 raises his ball chance and lowers his hit-by-pitch chance. The draft prompt
  checks this and would bring it to you.
- No read-through row and no job 10e game carries an Eye grade, so you have never seen Eye act. The draft prompt adds
  each of the 42 rows again with Eye 5 and with Eye 1.

## Job E (late on the fastball, "job 10g") - PARKED at the planning step, nothing changed

The draft prompt is docs/PROMPT_v14_desktop_job10g_2026-12-07.md, written for option (a) below and marked [E1].
No fit was run and results.json was not opened; the only numbers seen are the ones printed in v14/REPORT_job1.md.

### E1. [CLOSED - ruled Dec 7 17:10] Which single number is "the size job 1 measured"?
Job 1 measured this piece once per fit season and never as one number: -0.130 (-1.03 points of whiff chance) and
-0.125 (-0.98 points), in the piece table of v14/REPORT_job1.md, row 6. The bundle needs one number.
- Option (a): job 1's fit of this piece alone, run on 2022 and 2023 together (two added lines in the build that call
  job 1's own fit). The other two pieces stay digit for digit.
- Option (b): this piece fitted together with pieces 2 and 4, which is how the build fits those two today
  (v14/bundle/build.py:93-94). Pieces 2 and 4 would move slightly, so every call where they apply shifts a hair.
- Option (c): no fit; the average of job 1's two season numbers (about -0.1275), as v14/bundle/setups.py:144 does
  for the HS setup shifts.
- What changes: (a) and (c) are expected to differ only in the third decimal, a few hundredths of a point of whiff
  chance, so calls would almost never differ (an estimate; nothing was fitted). (b) also moves the other two pieces.
- Evidence: job 1 fitted each piece alone on one season (v14/job1/run.py:342); the build re-fits pieces on both
  seasons with job 1's code (v14/bundle/build.py:87-94).
- Recommendation (the loop's): (a).

### For your eyes (the planner's readings from existing text; say if any is wrong)
- The sign is negative: after a fastball swing-and-miss or foul, the next off-speed pitch (curve, slider, changeup)
  got FEWER swings and misses, in both seasons. The piece lowers the off-speed whiff chance on that one pitch; a
  fastball next gets nothing from it. That reads as "stay hard". If you meant the piece the other way, say so.
- It stacks with the setups: setups 1, 2, 3 and the setup 6 kind pairs also act on an off-speed pitch after a
  fastball, and job 8 sized them without this piece in its fit (v14/job8/run.py:540-560, :794). Nothing is adjusted.
- After a fastball whiff, the missed-pitch piece raises the fastball's whiff chance on the same next pitch where this
  piece lowers the off-speed ones. Job 1 measured each alone.
- "Fastball" is FB, SI and FC; "same at-bat" is the contract's existing rule; a fastball from another of our pitchers
  counts as the pitch before (job 1's flag has no pitcher condition; it matters only at a pitching change mid at-bat).
- The coach tap late_fastball stays a note only (contract 4.5); the trigger is the log event, as your ruling says.
- Contract numbering: job 10d was promised revision 17, so the draft takes no number ("revision 16, plus job 10g").
  The other way is to call it 18.
- Order of landing: this job and job A both rebuild the bundle's first stage, and jobs A, B and D's drafts check the
  starting hashes and cite engine line numbers. Whichever lands first, the other drafts must be re-checked against
  the new HEAD before they are built (the loop's check step does this).

# Round 2

## Job B (10d): readings that change calls, taken from the existing code's own definitions (not parked; overrule any)
The prompt checker listed every place where the job reads a ruling in a way that changes calls and another careful
reader might read it differently. Each was taken as the engine and contract already define the term. None is new.
1. A chase-up fastball counts as "up" for setup 1 (engine areas_of, app/engine_v14.js:714). This is what makes row 27
   "Fastball, chase up". If only zone spots counted, row 27 would be drawn among all close calls.
2. Setups 3, 4 and 9 have no area, so no aim test. A fastball with no spot still starts setup 3 (fastball, then
   changeup) and still narrows the draw (rows 1, 11, 18, 29, 37). Shown to you in round 1 before you ruled B1.
3. A coach spot or a door counts as the call's own aim. So a coach spot can now change which pitch is drawn (coach
   spot "up" makes every fastball strike start setup 1). Revision 16 said a spot never changes the pitch.
4. The starting spot is worked out before the aim test (B1 as you ruled it): tagged pitchers keep "up" or "in" and
   then start that setup.
5. Brake: "pitch type" is the HS kind (FB, SI, FC are one kind), as the group is defined today (engine :425-426).
   A foul on a sinker releases the brake for the four-seamer.
6. Brake: swings against any of our pitchers count, over the whole game, this at-bat included.
7. Brake: a taken pitch (ball, called strike, hit by pitch) does not release it; only a foul or a ball in play does
   ("latest swing").
8. Brake: only the group is braked ("it decides only while..."). The missed-pitch piece's higher whiff chance stays
   on after he fouls the pitch off.
9. Setup 7's aim test is zone spots only (up, up_in, up_away), not chase-up, as the existing test has it (engine :802).

## Job B (10d): a result for you to see - fastballs above the zone more than double (not parked: it follows B1 and C1 as ruled)
After job 10d, an untagged fastball strike gets no spot, so it no longer starts setup 1 (fastball up, then off-speed
low). The fastball chase-up still does, through its intent. When both are close, the chase-up wins the "starts" group
and the better-valued fastball strike is left out of the draw (app/engine_v14.js:883, :896-908).
- Size (review 1's own simulation, 120 games, 12,198 pitches, untagged arsenals, no coach spot, same states for both
  engines): fastball chase-up calls went from 361 (3.0%) to 830 (6.8%) of pitches; 0-0: 132 to 229; 0-1: 79 to 229;
  1-0: 19 to 80. In 697 of the 830 a better-valued fastball strike was close and left out. With no changeup in the
  arsenal: 3.8% to 9.0%.
- Read-through row 27 is the one example among the 42 rows (1-1, fastball above the zone, drawn 100%; reviewer:
  proposed "doubtful").
- Round 2 step 5, version (c) ("starting a setup only labels the call") measures exactly this side by side; the
  filter question will be parked for you with those numbers.

### B4. [CLOSED - settled by Dec 8 ruling 1] Update from review 2 (job 10d): it is a general pattern for any pitcher with no changeup, and it goes against "how a great pitching coach thinks", so it is shown to you as a question
Review 2's grid (blank grades, no tags, no coach choices, at-bat log of plain fastballs matching the count): after
job 10d, an untagged fastball strike with no spot starts nothing unless a changeup is in the arsenal (setup 3). The
fastball chase-up always starts setup 1. So for a fastball + slider or fastball + curveball pitcher, whenever the
chase-up fastball is anywhere in the close list and nothing finishes or goes back to a missed pitch, it is drawn
100% and the better-valued fastball strike is left out.
- Fastball + slider, fastball chase-up called (of 720): 0-1 200 -> 370; 1-0 20 -> 110; 1-1 46 -> 160; 2-2 18 -> 80;
  0-2 and 1-2 about the same. At 1-0 its smallest draw weight before narrowing was 0.001; at 1-1, 0.006.
- The call changed on 1,374 of 5,760 situations for fastball + slider, 1,820 of 5,760 for fastball + curveball, and
  0 of 5,760 with a changeup in the arsenal.
- Why the read-through hid it: every read-through pitcher but one has a changeup.
- Question: is a fastball above the zone, drawn every time because it "starts" fastball-up-then-off-speed-low,
  what you want at 1-0 and 1-1 for a pitcher with no changeup? Options:
  (a) keep it as built (B1 and "the filter stays", as ruled);
  (b) starting a setup only labels the call and no longer narrows the draw (version (c) of round 2 step 5 measures
      this side by side; it is the filter question again, for starts only);
  (c) something else you name.
- What each changes: (a) nothing; (b) the chase-up is drawn only by its own value, so it goes back to about its
  old share (3.0% of pitches in review 1's games, against 6.8% now).
- Recommendation (the loop's): decide with the three-column filter numbers from step 5, which show (b) directly.
- Job B is otherwise correct as ruled: both reviews found the engine does exactly the five fixes; the report is being
  amended to show this pattern. Job A (refit) does not depend on this choice and goes ahead.
- Correction from review 3 (job 10d): the "calls changed" totals in B4 are not all chase-ups. Review 3 sorted job 10d's
  own grid (same seeds) by old -> new call. Fastball + slider (1,307 changed of 8,640): fastball strike -> fastball
  chase-up 325; fastball strike -> off-speed strike (draw now open to all close calls) 636; fastball strike ->
  off-speed chase-down 36; fastball strike -> breaking-ball strike at 0-0 (setup 9) 299; other 11. Fastball +
  curveball (1,435): 481 / 538 / 109 / 298 / 9. So the larger effect for a pitcher with no changeup is that his
  fastball strike no longer narrows the draw and the off-speed pitch takes more calls; the chase-up is the second
  effect. Both follow B1 as ruled.
- Scale note from review 5 (job 10d): the B4 grid is a best case for the pattern (its at-bat logs are plain fastballs
  with no swings, so the missed-pitch group never steps in). In review 5's mixed sample (11 arsenals, real-looking
  logs, tags, coach spots), the aim fix changed about 3% of calls for pitchers with no changeup, against about 15%
  in the grid.
- Job B is built, reviewed clean twice (reviews 7 and 8 on 9257637a) and PARKED on B4 only.
- [CLOSED - ruled Dec 9, ruling 3: "Off-speed again: sets up the fastball."; built in round 4 as job L4] Information for Drew (label wording; the loop does not park on it): the sentence "Good setup pitch: second off-speed
  in a row sets up the fastball" also shows when the call is the THIRD off-speed pitch in a row. The report gives
  15 of 116 (test 41's random logs). Review 8, on at-bats the engine itself played, measured about half
  (980 of 1,878 such sentences). If you want it reworded (e.g. "another off-speed pitch sets up the fastball"),
  say so; it is a one-line label change for the app-hookup words.
- Job A (base refit) is DONE. For Drew to see in its report (v14/REPORT_job10c2.md): calls at 3-0 move toward
  fastball-group pitches (42.8% -> 47.3%; off-speed still 52.7%, so no fastball default); 3-2 changes most when
  intent and spot count (10.1%). Information, not a question: row 13 (3-2, bases loaded, 2 outs, tie, 7th) stays a
  changeup strike at 95.6% of the draw though the changeup is landing 2 of 4 and its 3-2 ball chance (0.3685) is now
  above the fastball's (0.3329); a reviewer reading as a coach would want the fastball (11 of 19) or curveball there.
  The refit did not cause the call.
- Job D (tag pooling, D1-D5 option a) is DONE. Facts for Drew from its reviews (v14/REPORT_job10f.md):
  - For pitchers with shape tags about 1 call in 8 to 1 in 11 changes (kept run 13.2%; a reviewer's own 8.7%); the mix
    of pitch kinds moves at most about 1 point. Pitchers without shape tags are untouched.
  - Row 36 (1-1, after a hard cutter in for a strike): the setup 2 finish the row was written to show (changeup away)
    is gone; the call becomes a back-door cutter, a second cutter in a row. The changeup's edge came from a tag effect
    at noise level (whiff +0.0875, error 0.193). A reviewer reading as a coach called the new call acceptable.
  - Row 41 (1-2, after two changeups): the two sinker chase options leave the mix, so the call is the front-door
    sinker every time (more predictable at 1-2).
  - Your D1 wording "no tag pair can end larger than today" holds for every shift, but after the single rescale 77
    rows have some outcome ratio further from 1 (90 cells; largest s6_SI.two-seam_CB.slow called 0.980 -> 0.937).

## Step 5 (job 10e2) - DONE at ed4a0cfd; the filter question is PARKED for you (it also settles B4)

### C2. [CLOSED - ruled Dec 8, ruling 1 (RULINGS.md); built in round 3 as job C2] Which should setups do in the draw among close calls?
- **(a) Keep the filter** (finishing a setup, then going back to a missed pitch, then starting a setup narrow the
  draw). Ruling C1 as it stands; changes nothing now. B4's pattern stays: with a fastball and a slider (or curveball)
  and no changeup, the fastball chase-up is the whole pool while a better fastball strike is close in 484 (FB+SL) /
  521 (FB+CB) of 5,760 grid situations.
- **(b) Turn it off** (only going back to a missed pitch narrows the draw). Same state and seed: 13.9% / 18.5% of
  calls change (plain / real game situations). 9 read-through rows change (15, 20, 27, 31, 33, 34, 35, 40, 41),
  including the setup-finish rows 33-35 and the front-door row 41. B4's whole-pool cases go to 0. A fastball-then-
  changeup finish right after a fastball swing-and-miss falls from 1,168 / 1,106 to 82 / 75. 3-0/3-1: 14 and 8 of
  2,000 calls change (to another strike).
- **(c) Starts only label** (finishing a setup and the missed pitch still narrow; starting a setup only labels).
  Same state and seed: 7.0% / 9.3% of calls change, all of them calls that starting a setup had narrowed.
  1 read-through row changes (27, "Curveball off today": fastball chase up becomes fastball strike). B4's whole-pool
  cases go to 0 (this is B4's option b). Fastball-then-changeup right after a fastball swing-and-miss stays close to
  (a): 1,039 / 921. No 3-0/3-1 call changes. Over whole games fewer setups get started, so fewer setups get
  finished too (setup 3 finishes 13,656 -> 11,935 and 16,520 -> 13,946).
- Also measured: first pitch of an at-bat is easier to guess under (a) (scout 82.5% / 79.2%) than (b) (72.2% / 65.6%)
  or (c) (71.8% / 65.1%); fastball share (a) 57.3% / 50.0%, (b) 54.5% / 47.5%, (c) 52.7% / 45.3%.
- What it takes: (b) or (c) needs an engine job (contract 4.2 step 4, `app/engine_v14.js:1172-1174`, tests); then
  job B (10d, parked on B4) can finish.
- Builder's recommendation (its own; it changes nothing): (c). The loop does not choose.
- Evidence: `v14/REPORT_job10e2.md` sections 1-2, `v14/job10e2/three_columns.md`, `b4grid.md`, `READTHROUGH.md`.

# Round 3 questions, ruled Dec 9 (RULINGS.md, "Drew's rulings, Dec 9")
- [CLOSED - ruling 2] E2, the fastball split: option (a), the "has he missed this same pitch?" check (the brake) only;
  the whiff bump stays one fastball group. "Either can't" was meant. Built in round 4 as job E3.
- [CLOSED - ruling 1] C2: option B (compare with the worst setup call) confirmed; going on after the failed check
  accepted this one time only; "too close to tell apart" gets no extra room; row 27's new call accepted.
- [CLOSED - ruling 3] Setup 4 label wording: "Off-speed again: sets up the fastball." Built in round 4 as job L4.
- Still open: G (parked), row 13, round-1 rows (13, 31, 15), job 10e's measuring choices.

# Round 4

## E3 (job 10j) - STOPPED under loop rule A (test 71 failed); built at dc9dba17, not measured
**Question:** test 71's last check, written by the loop manager, is wrong for 2 of 729 changed calls, where the
engine does exactly what ruling 2 says (a cutter-only pitcher after the hitter whiffed at another pitcher's four-seam:
the cutter is no longer "the pitch he missed"). May the job restart with the check fixed?
- (1) Reword the check: "two fastball kinds among the arsenal and the game log together, or two fastball pitches in the
  arsenal" (all 729 meet it). Builder's recommendation, and the loop manager's.
- (2) Drop it, keeping "every changed call has different group-2 members" (all 729 meet it).
Neither changes a call. Also for the restart: the prompt's pitching-change games pair pitcher 10 (four-seam, cutter)
with pitcher 8 (sinker), which share no fastball kind, so they can't show reading 6's example (a whiff against one
pitcher putting the other pitcher's same fastball in group 2). The loop manager would add a second reliever with a
four-seam (e.g. pitcher 2: four-seam, slider, changeup) to the pitching-change games. Evidence: `v14/REPORT_job10j.md`
("Why test 71 fails"), `v14/job10j/case12609.txt`.

# Round 4 questions, ruled Dec 10 (RULINGS.md, "Drew's rulings, Dec 10")
- [CLOSED - rulings 1-3] E3: restart from dc9dba17 with test 71's check as fix (1); add a four-seam reliever to the
  pitching-change games; measuring plan approved as written. Built in round 5.
- [CLOSED - ruling 4] Setup 4 label: "Good setup pitch: off-speed again sets up the fastball." (replaces round 4's).
- Still open: G (parked), row 13, round-1 rows (13, 31, 15), job 10e's measuring choices.

# Round 6

## [CLOSED - Drew's answer, Dec 10: option (b)] R13 (job 10m) - STOPPED under loop rule A (test 20 failed); built at c3308a8f, not measured, no freeze
**Question:** when the bases are loaded with three balls and the coach picks a chase spot, should the engine refuse
(error) or ignore the chase spot with a note and still call the best strike pitch?
- (a) Refuse with an error (what the loop manager's prompt said, copying the 3-0 / 3-1 rule). Test 20 (the walk option,
  which must pass unchanged) then fails on 6 of its 20,000 situations (bases loaded, 3-2, coach chase spot); its skip line
  would have to change, which the hard limits forbid without your word. No call is made in that state.
- (b) Ignore it with a note, as the engine already does for pitch-around, off today and shake-off ("Chase spot ignored: a
  walk forces in a run."). The call is the best strike pitch, zone, no spot. Test 20 passes unchanged. At 3-0 and 3-1 the
  existing error stays.
- (c) Keep the coach's chase spot. Goes against your rule ("aimed at the zone").
The rest of the rule is built and row 13 calls Fastball, strike, no spot in a development run (not a measurement).
Recommendation (builder's and the loop manager's own): (b). The failure comes from the loop manager's wording in the
prompt, not from your rule. Evidence: `v14/REPORT_job10m.md`; `v14/job10m/test_after.txt`; `app/engine_v14.js:990` at
c3308a8f.

## Blind set (G part 1), Dec 10: the spot given to V1.3 for each logged real pitch

HS data has no location; the V1.3 app logs a spot with every pitch. The build used `middle`. Review 2: with `down-middle`
only 129 of 200 list-1 V1.3 calls stay the same (36 become equal to V1.4's), with `up-away` 108 of 200 (48 equal). `middle`
makes V1.3 read pitchers as missing the zone (landing mean -0.069 per pitch). V1.4 gets aim null (neutral by contract).
Options: (a) keep middle and state the bias; (b) logged pitches stay out of V1.3's landing record, umpire read and spot
usage (as the app already does for chase targets); (c) a spot whose expected strike rate matches real HS; (d) the spot
V1.3 itself called when it called the same pitch, else middle. Recommendation (the writer's own): (b). Each changes V1.3's
calls; only the list-1 pool would be rebuilt. Details: `v14/REPORT_blind.md`.
