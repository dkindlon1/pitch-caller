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
