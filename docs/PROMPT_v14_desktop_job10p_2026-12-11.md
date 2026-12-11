# V1.4 jobs 10p (TODAY), 10q (SCALE), 10r (CH0b): round 7, step B

Written by the loop manager on Dec 11, 2026, from Drew's rulings of Dec 11, step B (`v14/loop/SUMMARY.md` "Drew's
rulings, Dec 11, step B", copied word for word; also `v14/loop/RULINGS.md`). Three jobs, **in this order, one change per
job**, each done only after two clean reviews in a row. Each job starts from the commit where the previous one finished.
Jobs 10n and 10o (`docs/PROMPT_v14_desktop_job10n_2026-12-11.md`, `docs/PROMPT_v14_desktop_job10o_2026-12-11.md`, their
reports and `v14/job10n/`, `v14/job10o/` scripts) are the models: reuse their scripts and follow their shape.

## 0. Where and how (every job)

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- `v14/loop/HARD_LIMITS.md` holds in full, with loop rules A and B. **Create, move or delete no tag** (the only tag allowed,
  `v14-engine-frozen-2`, is the loop manager's, after all three jobs). Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), messages ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, production, Supabase or `app/engine.js`. HS data 2022-2023 only.
- START = the commit you start from. Save START's engine (and bundle, if the job changes it) under
  `"$PITCHIQ_DATA/fits/v14/<job>/"`. Old = START's engine, new = the job's; same states and seeds. Where the bundle changes,
  run both engines on the new bundle if START's engine gives the same output on both bundles (check it, as job 10n did);
  otherwise give each engine its own bundle and say so.
- 22 workers, the 48 GB memory guard, fixed seeds, one serial-vs-parallel equality check.
- **Loop rule A:** if one of the job's own checks fails, stop, commit what you have, and report.
- Pass rules and scripts committed before any number they judge is read.
- Full measuring each job, as jobs 10n / 10o: read-through (42 rows), whole games World P and World R, 3-0 / 3-1 stream
  (`rngFrom(20261207)`, 2,000 each), E3's two-fastball games; plus the bases-loaded stream (job 10m's seed) for jobs 10p
  and 10q. Every changed read-through row listed with old vs new reason line. Report every game total that differs from
  the previous job's and say why (the games are played by START's engine).
- Each job's pass rules include: guard 0 failures and `node app/engine_v14_test.js` ALL TESTS PASSED on the final commit;
  tests 19 and 20 text unchanged and ok; `app/engine.js` unchanged; every change in the states the ruling touches; row 13
  and L1-046 (tests 74 / 83 and 79) still call the fastball; no chase pitch at 3-0 / 3-1 / bases loaded with three balls on
  any measured call; hard rules on both engines; serial equals parallel; each breakage caught.
- Contract: next revision each job, Drew's ruling quoted word for word, change-log line. `CODE_VERSION`
  `'engine_v14 job10p (contract rev 26)'`, then `job10q (rev 27)`, then `job10r (rev 28)` (next number if the branch is at
  another); first-line comment the same. Rebuild `app/engine_v14_bench.html` with the existing builder (test 13).
- Report `v14/REPORT_job10<p|q|r>.md`: Drew's ruling quoted word for word at the top; answer first; calls changed
  everywhere, by count; every changed read-through row; pass rules; tests changed (each with its reason) and added;
  breakages; guard and test output pasted in full, fresh on the final engine commit; "Decided by the loop", flagged where it
  touches a call. If your tool refuses to write the report, return its full text.

## 1. Job 10p, TODAY (ruling 1)

> 1. Today's results: 2× the measured size, at every count, since today's results feed every pitch's value.

**Change.** Today's term (piece 2) counts twice the measured size everywhere it is used: in `pitch_chances` (every pitch's
chances, so every count and every value) and in job 10n's strike measure. Put it in the bundle as
`settings.today_scale: 2` (a coaching number, next to `close_runs` and `today_pseudo`); the measured `pieces.p2_ball`
stays as fitted. The size used is `today_scale * p2_ball`. Nothing else changes (blend, pseudo-count 4, clip). Write the
field with a small script like `v14/job10n/pooled.py` (every other field byte for byte, hash recomputed), make
`v14/bundle/build.py` write it, update `test_bundle.py` and `SOURCES.md`; `load_bundle` requires it (plain message).
Report T2's tables (`v14/REPORT_today_sizes.md`) are the forecast: the read-through and game counts should agree with T2's
2x column in shape (not a pass rule; the game states differ).

**Loop manager's readings (Decided by the loop, flagged):** P1 the scale is a bundle setting, not an edited `p2_ball`;
P2 "every count" = everywhere piece 2 is used (both places); the other use of `strike_rate` (`working_kinds`, the today
landing words) has no size and is untouched.

**Tests (add):**
- **89** a plain fastball at 0-0 (no grade, no history, plain hitter, as T2 built it), 2 of 8 today: strike chance moves
  about -8 points (T2: -8.2; check -8.2 to one decimal); 25 of 30 about +12 (T2: +11.8).
- **90** L1-046 (test 79) and row 13 (tests 74 / 83) still call the fastball (79 / 83 may stay as the check; say which).
- **91** random situations: the result equals a copy of START's engine whose piece-2 size is doubled, in every field but
  `code_version` (the change is exactly the size).
Breakages (at least three): scale left out of `pitch_chances`; scale left out of the strike measure; scale applied twice.

## 2. Job 10q, SCALE (ruling 2)

> 2. Strike grades mean the same for every pitch. In the "best strike pitch" measure (3-0, 3-1 and bases loaded with three
> balls), a grade's effect is measured from one shared average strike rate (all pitch kinds pooled), with one shared step
> per grade point, not each kind's own average and step. So equal grades and equal records today mean equal strike
> pitches, and only then does the tie rule apply. Build it in that measure only. Also report, without building, how many
> calls would change if grades meant the same everywhere in the engine.

**Change, in job 10n's strike measure only** (`strike_measure`; nothing else in the engine):
- step 2 (grade): `exp(-g_ball_shared * (strike_grade - center))` instead of `g_ball[t]`;
- step 3 (today): piece 2's blend toward `strike_rate_shared` instead of `strike_rate[t]`:
  `x2 = logit((s + 4 m) / (n + 4)) - logit(m)` with `m = strike_rate_shared` (the size as job 10p left it).
So two pitches with equal grades and equal records today have exactly equal measures, and the tie order (count table,
value, arsenal order) decides.

**The two shared numbers (bundle, added like `base_pooled`):**
- `strike_rate_shared`: job 1's `piece_x` computes `m_t` as the mean strike of the rows of kind t
  (`v14/job1/run.py` ~line 254); the shared rate is the same mean over all those rows (every kind together), same frame.
- `grades.g_ball_shared`: the bundle's B3 method (`v14/bundle/build.py` `task_b3` / `_spread`: pitcher-season units, O/E of
  balls against the base table, spread, `g = half the square root of the spread`) run once over the units of every kind
  together (each pitcher-season-kind unit as it is now, not split by kind). Factor the code so the per-kind `g_ball` is
  unchanged (assert it).
Both from HS 2022-2023 with the guard on; add with a small script, every other field byte for byte, hash recomputed;
`build.py`, `test_bundle.py`, `SOURCES.md` updated; `load_bundle` requires them.

**Loop manager's readings (Decided by the loop, flagged):** S1 the shared rate = the pooled mean of the same rows; S2 the
shared step = the B3 method over all kinds' units together; S3 only the strike grade (no confidence grade is in the
measure); S4 everywhere else the engine keeps `g_ball[t]` and `strike_rate[t]`.

**Report only, no build: "grades everywhere".** On a copy of the new engine (scratch, never committed into `app/`) where
`grade_start` uses `g_ball_shared` for every kind (the strike grade everywhere), count calls changed against the new engine
in World P and World R (and the read-through), by count. Give a second line with the confidence grade shared too
(`g_miss` pooled by the same method), if it costs little; say which.

**Tests (add):**
- **92** 3-0, no log: FB 5 / CB 5 and FB 6 / CB 6 each give exactly equal measures (`===`), and the tie rule decides
  (show which step: count table, then value, then arsenal order).
- **93** 3-0, no log: FB 6 / CB 5 calls the fastball.
- **94** 3-0, no log: FB 5 / CB 6 calls the curveball.
- **95** equal grades and equal records today (for example 5 of 10 each) give equal measures; L1-046 and row 13 still the
  fastball.
- Update test 84's own recomputation to the shared numbers.
Breakages (at least three): kind step back in the measure; kind rate back in the measure; shared numbers also used
outside the measure.

## 3. Job 10r, CH0b (ruling 3)

> 3. Coach choices are exempt from the early-chase rule. The rule at 0-0, 1-0, 1-1, 2-0 and 2-1 only limits the engine's
> own chase calls. When the coach picks pitch-around or a chase spot, chase pitches mix as they did before CH0.

**Change.** Job 10o's filter (`EARLY_COUNTS ... && j !== bi`) does not apply when pitch-around is in force (coach
`pitch_around` with first base open) or the coach picked a chase spot. Then the close list is built exactly as before
job 10o. Everything else stays.

**Loop manager's readings (Decided by the loop, flagged):** C1 pitch-around picked but ignored (first base occupied) is
not exempt: it has no effect, so the calls are the engine's own and the rule holds; C2 pitch-around plus a coach zone
spot: only strike calls are legal, nothing to exempt (unchanged).

**Tests (add):**
- **96** pitch-around in force at 1-0: the close list and draw equal those of "the current engine without job 10o's
  filter" (a copy of START's engine with the filter line removed; call it NOFILTER), in a state where chase calls mix (at
  least two chase calls in the draw).
- **97** a coach chase spot at 0-0: the spot is honored and the draw is the normal mix (at least two pitches with that
  intent), equal to NOFILTER's.
- **98** no coach choice at the five counts: job 10o's rule still holds (test 86's check without coach choices).
- Update test 86 (its "only chase calls legal: one best chase call" part becomes the exemption).
Breakages (at least three): exemption off; exemption also for no coach choice; exemption for pitch-around ignored with
first base occupied.
Measuring adds job 10o's coach-choice stream (seed 20261212): calls changed, all under pitch-around in force or a chase
spot, and on those states the result equals NOFILTER's in every field but `code_version`.
