# V1.4 job 10o (round 7, job CH0): fewer early chase calls

Written by the loop manager on Dec 11, 2026, from Drew's ruling 3 of Dec 11 (`v14/loop/RULINGS.md`, last section, and
`v14/loop/SUMMARY.md` "Drew's rulings, Dec 11"). One change: Drew's ruling 3. It starts after job 10n (S30) is done
(two clean reviews). Job 10n (`docs/PROMPT_v14_desktop_job10n_2026-12-11.md`, `v14/REPORT_job10n.md`, `v14/job10n/`) and
job 10m are the models: reuse their scripts and follow their shape. **Do not create, move or delete any tag.** The bundle
does not change in this job.

## 0. Where and how

Exactly as job 10n's section 0 (worktree, branch, PITCHIQ_DATA, HARD_LIMITS with loop rules A and B, commit as Claude,
push, nothing touches main / tags / production / Supabase / `app/engine.js`, HS 2022-2023 only, 22 workers with the 48 GB
guard and fixed seeds, one serial-vs-parallel check, pass rules and scripts committed before any number they judge).
START = the commit you start from; save its engine as `"$PITCHIQ_DATA/fits/v14/job10o/engine_old.js"`. Same bundle on
both sides (unchanged).

## 1. Drew's ruling (copy exactly into the contract and the report)

> 3. Fewer early chase calls. At 0-0, 1-0, 1-1, 2-0 and 2-1, a chase call enters the draw only when it's the single best
> call outright, not just "too close to call." Strike calls still mix as now. At 0-1, 0-2, 1-2 and 2-2, nothing changes.

## 2. The change, exactly

In `call_v14`, where the close list is built (the branch that is not "a walk forces in a run"): at **0-0, 1-0, 1-1, 2-0
and 2-1**, a close call with a chase intent (`chase_up`, `chase_down`, `chase_away`) is kept only if it is the best legal
call (`bi`, the call the engine ranks first, as now). Every other chase call is left out of the close list. Strike calls
are kept exactly as now, with the same weights (`1 - gap / margin`). The best chase call, when kept, keeps weight 1.

This happens before the draw groups (finishes / missed / starts), so a chase call left out cannot come back through them;
the groups then work on the shorter list exactly as now. Nothing else changes: values, the best call, the runner-up, the
walk option, spots, labels, the reason line's words (it names only the calls in the pool, as now). At every other count
nothing changes (0-1, 0-2, 1-2, 2-2 by the ruling; 3-0, 3-1, 3-2 are already decided by Drew's other rules).

`CODE_VERSION` becomes `'engine_v14 job10o (contract rev 25)'` (take the next revision if the branch is at another
number, and say so); the first-line comment the same. Rebuild `app/engine_v14_bench.html` with the existing builder
(test 13).

**The loop manager's readings (list each under "Decided by the loop", flagged, in the report):**
- E1 "The single best call outright" = the best legal call as the engine ranks it now (`bi`; in a decided game, fewest
  runs). On an exact value tie the engine's existing order picks `bi` (the first in arsenal / intent order); only that one
  is kept.
- E2 The ruling applies whatever the coach chose. With pitch-around in force (only chase intents legal) or a coach chase
  spot, the draw at those five counts becomes the one best chase call (no mixing among chase pitches). Count how many calls
  this touches in the measurements (with random coach choices, section 5) so Drew can see it.
- E3 The filter runs before the draw groups (above).
- E4 No new `why.rules` entry (the best call is never removed); the left-out chase calls do not appear in `draw.close`.
Add anything else you decide, flagged where it touches a call.

## 3. Contract

Next revision: status line; the rule in the draw section (4.2) with Drew's ruling quoted; change-log line "Dec 11
(revision 25, Drew, Dec 11: ruling 3): at 0-0, 1-0, 1-1, 2-0 and 2-1 a chase call enters the draw only as the best call".

## 4. Tests

Change existing tests only where the rule requires it (their pool recomputation or a random comparison against an older
engine at the five counts); list each with its reason. Tests 19 and 20 must pass unchanged. Add:
- **86** at the five counts, on random situations (own seed, with and without random coach choices): no chase call in the
  draw unless it is the best legal call (`bi` recomputed in the test from `explain()` values); every close strike call of
  START is still in the draw with the same weight; the pool is START's pool minus the chase calls other than `bi`.
- **87** at 0-1, 0-2, 1-2 and 2-2 (and 3-x): output equals START's in every field but `code_version` on random situations
  (own seed); chases there unchanged, including a hand-made 0-2 and a 1-2 state where START mixes a chase call with others.
- **88** a hand-made 1-1 (or 0-0) state where START mixes a strike call and a chase call that is not the best: the chase
  call is gone, the strike call remains; and one where the chase call is the best: it stays, mixed with the close strike
  calls.
Break it on purpose at least four ways and show each fails a test while the unbroken engine passes: rule off; rule applied
at 0-1 / 0-2 / 1-2 / 2-2 too; best chase call also removed; strike calls also filtered to the best only.

## 5. Pass rules (`v14/job10o/PASS_RULES.md`; commit before any number they judge is read; never change them afterwards)

1. Guard 0 failures; `node app/engine_v14_test.js` ALL TESTS PASSED, on the final commit.
2. Tests 19 and 20 unchanged and both ok. Bundle and `app/engine.js` unchanged (sha256).
3. Every call or other output field that changes (but `code_version`) is at 0-0, 1-0, 1-1, 2-0 or 2-1, everywhere measured.
4. In every state at those counts, the new draw pool is START's minus its chase calls other than the best legal call,
   recomputed independently (from `explain()` values or START's output); no call leaves or enters otherwise.
5. Read-through: every changed row is at one of the five counts and lost a non-best chase call; START's side equals job
   10n's new side on every field shown.
6. Hard rules on every measured call of both engines.
7. Serial equals parallel on the sampled tasks.
8. Each breakage fails at least one test; the unbroken engine passes them.
9. Nothing else is a pass rule: how many calls change, chase share by count, and the pitch mix are shown, not judged.

## 6. Measurements (old = START's engine, new = this job's; same states, seeds, bundle)

Outputs under `v14/job10o/`, as job 10n's:
1. Read-through (42 rows): every changed row old vs new with its reason line.
2. Whole games, World P and World R: calls changed of the total, by count; chase calls by count old vs new (share of all
   calls at that count); how many mixed draws became unmixed.
3. 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 each): calls changed (expected 0), no chase, hard rules.
4. E3's two-fastball games: calls changed, by count; chase share by count old vs new.
5. A coach-choice stream (own fixed seed, 2,000 states at each of the five counts with random coach choices including
   pitch-around with first base open and coach chase spots): calls changed, and how many of those are under pitch-around
   or a chase spot (reading E2).

## 7. Report `v14/REPORT_job10o.md`

Answer first: calls changed everywhere by count; chase share at each of the five counts before and after (plain and real
games); 0-1 / 0-2 / 1-2 / 2-2 unchanged. Then every changed read-through row, old vs new, with its reason line; pass
rules; tests changed and added; breakages; guard and `node app/engine_v14_test.js` output pasted in full, fresh from the
final engine commit; files changed; "Fixes I made"; "Decided by the loop" (E1-E4 and yours, flagged where they touch a
call).

Return: commit ids, the answer section, every changed read-through row, and anything you could not do.
