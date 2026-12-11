# V1.4 job 10n (round 7, job S30): the best strike pitch at 3-0 and 3-1, and a new measure for it

Written by the loop manager on Dec 11, 2026, from Drew's ruling 1 of Dec 11 (`v14/loop/RULINGS.md`, last section, and
`v14/loop/SUMMARY.md` "Drew's rulings, Dec 11"). One change: Drew's ruling 1. Job 10m (`docs/PROMPT_v14_desktop_job10m_2026-12-10.md`,
`v14/REPORT_job10m.md`, `v14/job10m/`) is the model: reuse its scripts (read-through, games, 3-0 / 3-1 stream,
bases-loaded stream, checks, breakages) and follow its shape.

The engine was frozen at tag `v14-engine-frozen` (04bc533a). Drew unfroze it for three changes only. **Do not move,
delete or create any tag.**

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first. Every line holds, including **loop rules A and B**. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), each message ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags, production, Supabase or `app/engine.js` (V1.3). HS data 2022-2023 only; 2024, 2025 and 2026 stay closed.
- **The bundle changes by one added field only** (section 3a). Every other field stays exactly as it is.
- START = the commit you start from (`git rev-parse HEAD`); its engine equals the frozen engine (sha256 cfc2c6c5...).
  Save START's engine as `"$PITCHIQ_DATA/fits/v14/job10n/engine_old.js"`. Both engines run on the **new** bundle (the old
  engine ignores the added field; check that START's engine gives the same output on the old and the new bundle for the
  read-through and 2,000 random situations, apart from `bundle_hash`), so `bundle_hash` is equal on both sides.
- Heavy runs in parallel over cores minus 2 (22 workers) with the existing 48 GB memory guard and fixed seeds; one
  serial-vs-parallel equality check, as job 10m did.
- **Loop rule A:** if one of this job's own checks fails, stop, commit what you have, and report. Do not switch approach.
- Commit the pass rules and scripts before anything that gives a number they judge. No trial runs before that commit.
- Plain words. Answer first. If your tool refuses to write a file, return its full text and name the file.

## 1. Drew's ruling (copy exactly into the contract and the report)

> 1. 3-0 and 3-1: the call is the pitcher's best strike pitch.
>    "Best strike pitch" = the pitch most likely to land for a strike for THIS pitcher, judged by the coach's strike grade
> and today's results. The high school count table must not decide it. Compare pitches as if they shared the same base
> strike chance at this count (the pooled table across pitch kinds at this count), then apply each pitch's grade and
> today's results. Only an exact tie goes to the HS count table, then the normal value.
>    Use this same "best strike pitch" measure for the existing rule when a walk forces in a run (bases loaded, three
> balls, including 3-2).
>    Intent strike, no spot unless the coach picked a zone spot. A curveball or changeup is still called when it's his
> best strike pitch.
>    Example that must change: blind-set situation L1-046 (bases loaded, 3-0, curve 2 of 8 today, fastball 17 of 30,
> grades FB 5 / CB 6) should call the fastball. If it doesn't, report why.

## 2. First: L1-046 on START (report only)

Rebuild blind-set situation L1-046 in full (list 1, item `L1-046` in `v14/blind/index.html`; the full situation is rebuilt
by the blind set's own code, `v14/blind/lib.js` / `verify.js`, which recomputes every item). Give START's call, draw and
reason line, and from `explain()` each pitch's strike chance (1 - P[ball] - P[hbp]) and the pieces behind it (base row at
3-0 for its kind, grade term, today's term). Say in two or three plain sentences why START called what it called.
Write the situation out in full for test 79 (section 5). This reads START only and judges nothing, so it may run first.

## 3. The change, exactly

### 3a. The pooled table (bundle)

Add one field to the bundle: `base_pooled: { "<b>-<s>": [6] }`, for the 12 counts, = the count's mix across all pitch
kinds that job 1's `fit_A` already uses (`v14/job1/run.py` line ~150: `q = (cnt + 1) / (cnt.sum + 6)`, all HS 2022 +
2023 pitches at that count, every kind including the unknown kind, one pseudo-pitch per outcome). Compute it with the same
code (factor `q` out of `fit_A` into a function both use, so `fit_A`'s numbers are unchanged; assert that), from the same
rows (`J.features(J.load_seasons())`, guard on). Write it into `app/engine_v14_bundle.json` with a small script
(`v14/job10n/pooled.py`) that leaves every other field byte for byte as it is and recomputes `hash` the way
`v14/bundle/build.py` does; make `build.py` / `assemble` write the same field so a full rebuild would give it, and update
`v14/bundle/test_bundle.py` and `v14/bundle/SOURCES.md` for it (do not re-run the full bundle build). Show: every other
field canonical-equal to START's bundle; the new hash; the 12 rows (each sums to 1). The engine's `load_bundle` requires
the field (a plain message if it is missing), like `p6_whiff`.

### 3b. The measure ("the best strike pitch")

For one arsenal pitch `a` (HS kind `t`) at count `cnt`, its **strike measure** is computed from the bundle and the
situation only:
1. `v = base_pooled[cnt]` (the same six numbers for every pitch).
2. Grade: `v[0] *= exp(-g_ball[t] * (strike_grade - center))` (contract 3.3's existing mapping, ball only); no grade means
   no change. Rescale to sum 1.
3. Today: piece 2 exactly as `pitch_chances` applies it (same `x2` from this pitcher's game log and shake-offs, blended
   toward `strike_rate[t]` with `today_pseudo`, size `pieces.p2_ball`, same clip), on the ball chance; rescale.
4. Strike measure = `1 - P[ball] - P[hbp]`.
Nothing else enters it: no pitcher history pull, no hitter terms, no confidence grade, no pieces 4 / 6, no setup terms, no
chase ratios. (Note for the report: since step 1 is the same for every pitch, the order comes from steps 2-3 only; the
pooled table sets the number shown, and the order of ties.)

**The best strike pitch** = among the pitches still legal at intent strike (coach "off today" and shake-off remove pitches
exactly as now), the highest strike measure. Only when two measures are exactly equal numbers: the higher HS count-table
strike chance `1 - base[cnt][t][0] - base[cnt][t][1]`; if still equal, the better value (in a decided game, fewer runs
allowed, as the engine ranks there); if still equal, the first in the arsenal.

### 3c. Where it applies

- **3-0 and 3-1, any bases, any outs, any score, decided or not**, when pitch-around is not in force (pitch-around in
  force = coach `pitch_around` with first base open; then only chase intents are legal and nothing changes). The call is
  the best strike pitch, intent strike. The draw holds that one call (`close` = [it], weight 1, `among` `'best_strike'`,
  `mixed` false). No spot (`spot`, `spot_source` null; no door, no setup spot), unless the coach chose a zone spot, which
  shows with source coach. A coach chase spot at 3-0 / 3-1 without pitch-around keeps the existing error.
- **When a walk forces in a run (bases loaded, three balls, including 3-2):** job 10m's rule stands as it is (option (b),
  the note, no spot, one-call draw), except that its "strike chance from `eval_call`" is replaced by this measure and
  tie order.
- `why.rules`: keep the existing entries; at 3-0 / 3-1 outside bases loaded add `{ rule: 'best_strike_3_0_3_1', removed:
  [...] }` listing the legal strike calls valued above the chosen one (only when there are any), as job 10m does for its
  rule. The setup label, runner-up and walk option are worked out as job 10m does them.
- Reason line at 3-0 / 3-1 outside bases loaded: keep "3-0: throw a strike." and then the same sentence job 10m uses for
  the pitch ("Fastball: the pitch most likely to land for a strike (landing today, 17 of 30 for strikes)."). Bases-loaded
  wording unchanged. Leave out "too close to call" and the game / on-deck lines.
- `explain()` gains the measure for each pitch (for example `strike_measure`), information only.

`CODE_VERSION` becomes `'engine_v14 job10n (contract rev 24)'`; the engine's first-line comment says revision 24.
Rebuild `app/engine_v14_bench.html` with the existing builder (test 13), as jobs BENCH and 10m did.

**The loop manager's readings (list each under "Decided by the loop", flagged, in the report):** D1 the pooled table is
`fit_A`'s count mix, added to the bundle; D2 only the strike grade and today's results enter the measure (no history, no
hitter, no confidence grade, no pieces 4 / 6, no setups); D3 "today's results" is piece 2 exactly as the engine computes it
(blended toward the kind's average strike rate, shake-offs counted as now); D4 no grade = no change; D5 the tie order
(count table, then value, then arsenal order); D6 pitch-around in force at 3-0 / 3-1 is unchanged, and the rule applies in
decided games; D7 output names and reason-line words. Add anything else you decide, flagged where it touches a call.

## 4. Contract

Revision 24: status line; the 3-0 / 3-1 rule and the measure in the legal-calls / draw sections, with Drew's ruling
quoted; the bases-loaded section points at the same measure; `base_pooled` in the bundle section; the new rule name in the
output section; change-log line "Dec 11 (revision 24, Drew, Dec 11: ruling 1): the best strike pitch at 3-0 and 3-1, by
the coach's strike grade and today's results on the pooled count table; the same measure when a walk forces in a run".

## 5. Tests

Change existing tests only where the rule requires it (a 3-0 / 3-1 or bases-loaded three-ball state in their expected
outputs or in a random comparison against an older engine; test 74-78's measure); list each with its reason. Tests 19 and
20 must pass unchanged. Add (Drew's list first):
- **79** L1-046 (written out in full) calls the fastball, strike, no spot.
- **80** 3-0, grades FB 6 / CB 5 / CH 5, no game log: the fastball is called.
- **81** 3-0, grades FB 5 / CB 6 (and the same with a changeup present at 5), no game log: the curveball is called.
- **82** grades equal, curveball 8 of 10 today, fastball 3 of 10: the curveball is called (at 3-0 and at 3-1).
- **83** row 13 (test 74's state) still calls the fastball (test 74 itself may stay as the check, say which).
- **84** on random 3-0 / 3-1 and bases-loaded three-ball situations with random grades, logs and coach choices: every call
  is intent strike and the best strike pitch recomputed in the test from the bundle (own code, not the engine's function),
  tie order as 3b; no chase; a zone spot kept; pitch-around in force at 3-0 / 3-1 unchanged against START; START's output
  everywhere else equal in every field but `code_version`.
- **85** exact tie: two pitches with equal measures (same kind and grade, empty log) -> the count table, then value, then
  arsenal order, each step shown deciding at least once (a fixture bundle where needed, as test 78 does).

Break it on purpose at least five ways and show each fails a test while the unbroken engine passes: rule off at 3-0 / 3-1;
measure on the HS count table (`base[cnt][t]`) instead of the pooled one; grade left out; today left out; tie straight to
value (count table skipped).

## 6. Pass rules (commit before any number they judge is read; never change them afterwards)

`v14/job10n/PASS_RULES.md`, shaped like job 10m's:
1. Guard 0 failures; `node app/engine_v14_test.js` ALL TESTS PASSED, on the final commit.
2. Tests 19 and 20 text unchanged and both ok. `app/engine.js` unchanged. Bundle: only `base_pooled` added (every other
   field canonical-equal to START's), `fit_A` unchanged.
3. Every call or other output field that changes (but `code_version`) is in a 3-0 / 3-1 state (pitch-around not in force)
   or a bases-loaded three-ball state, everywhere measured.
4. In every such state measured, the new call is intent strike, the best strike pitch recomputed independently from the
   bundle (3b), one-call draw `among` `'best_strike'`, no spot unless a coach zone spot.
5. Read-through: row 13 calls Fastball, strike, no spot; every changed row is a state of rule 3; START's side equals job
   10m's new side on every field shown.
6. L1-046 (test 79) calls the fastball. (If it doesn't, that is a failed check: stop and report why, as Drew asked.)
7. Hard rules on every measured call of both engines.
8. Serial equals parallel on the sampled tasks.
9. Each breakage fails at least one test; the unbroken engine passes them.
10. Nothing else is a pass rule: how many calls change, at which counts, and the pitch mix are shown, not judged.

## 7. Measurements (old = START's engine, new = this job's; same states, seeds and bundle)

Outputs under `v14/job10n/`, as job 10m's:
1. Read-through (42 rows) -> `readthrough.json`, `v14/READTHROUGH_job10n.md`: every changed row old vs new with its
   reason line.
2. Whole games, World P (plain) and World R (real game situations): calls changed of the total; 3-0 / 3-1 and
   bases-loaded three-ball states, how many and how many change, by count; pitch mix there old vs new.
3. 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 each): calls changed, pitch mix old vs new, no chase, hard rules.
4. E3's two-fastball games: calls changed, by count.
5. Bases-loaded three-ball stream (job 10m's seed, 2,000 each at 3-0 / 3-1 / 3-2): calls changed, pitch mix old vs new.
6. In each, how often the new call is not a fastball (Drew: a curveball or changeup is still called when it's his best).

## 8. Report `v14/REPORT_job10n.md`

Answer first: L1-046 before and after (call, reason line, the measure per pitch); calls changed everywhere (read-through /
plain / real / 3-0 / 3-1 / two-fastball / bases-loaded stream) by count; row 13. Then every changed read-through row, old
vs new, with its reason line; pass rules; tests changed and added; breakages; guard and `node app/engine_v14_test.js`
output pasted in full, fresh from the final engine commit; files changed; "Fixes I made"; "Decided by the loop" (D1-D7 and
yours, flagged where they touch a call).

Return: commit ids, the answer section, every changed read-through row, and anything you could not do.
