# Hard limits (copied from Drew's loop instructions, Dec 7 2026). No subagent may break these; every reviewer checks each one.

1. Only branch feat/v14-partner (worktree C:/dev/pc-v14). Nothing touches main, tags, production, Supabase or
   app/engine.js (V1.3). No force-push. Commit as Claude
   (git -c user.name=Claude -c user.email=noreply@anthropic.com). Data out of git. Push each job to
   origin feat/v14-partner.
2. HS 2022 and 2023 only. No HS data after 2023, no snapshot or archive files. Guard first
   (python tests_guard_2026.py), output pasted.
3. A pass rule is written and committed before any number it judges is read. It is never changed afterwards.
4. No new rules, caps, floors or thresholds. Fix causes at the source. One change per job; nothing outside the
   job's scope changes.
5. Existing tests change only where the job's change requires it, and each change is listed with its reason.
   Coach checks (test 19) and the walk option (test 20) must pass. If one fails, find the cause; never force it.
6. Nothing is called done, fixed or verified unless the command was run in this loop and its output is pasted
   in the report.
7. Plain words in every report and question. Short reports, answer first.

## When to park instead of deciding
Stop and report back "PARK" with the question (do not decide yourself) when:
- the job needs a choice RULINGS.md does not settle, or two rulings conflict;
- a pass rule fails, or a result goes against one of Drew's ideas (show him; never settle it quietly);
- a step would take more than an hour of compute;
Each park entry: the question in one plain sentence, the options, what each would change in the calls, the
evidence with file and line, and a recommendation marked as the writer's own. Never guess a ruling to keep moving.

## Environment
- PITCHIQ_DATA=C:\dev\pitchiq-data-final (set it in every shell).
- Tests: python tests_guard_2026.py ; node app/engine_v14_test.js
- Heavy work: parallel across cores minus 2 (machine has 24), memory guard, fixed seeds so results match a serial run.

## Change to the parking rule (Drew, Dec 7, round 2) - this replaces the first park condition above
Park only a choice that changes a call, or a bundle number that changes calls. For anything else (label
wording, check formulas, numbering, file layout), take the option closest to the existing code and contract,
and report it back under the heading "Decided by the loop" (what was open, what was chosen, why it is the closest
to existing code and contract, file and line). The manager writes these into LOG.md; Drew reads that list afterwards.
The other park conditions stand: a pass rule fails, a result goes against one of Drew's ideas, a step over an hour
of compute.

## Loop rules added by Drew (Dec 9, round 4) - these hold over anything above
A. If one of a job's own checks fails, stop that job and report to Drew. Don't switch approaches and go on.
B. Wording slips in the loop's own reports (line numbers, section references, out-of-date review ranges, phrasing) are
   minor. They go in OPEN_MINORS.md and never block a job. Only something that touches a call, a count, a rule, a test
   result or the data blocks.
(Reviewers grade by rule B: a review is clean when it finds no blocker of that kind.)

## Round 6 (Drew, Dec 10): the one tag allowed
The only tag allowed is `v14-engine-frozen` on the final R13 commit of feat/v14-partner, made by the loop manager and only
if every freeze condition in SUMMARY.md "Drew's rulings, Dec 10, round 6" holds. Builders and reviewers create no tags.

## Round 7 (Drew, Dec 11): tags
The engine is unfrozen for the three Dec 11 changes only. Tag `v14-engine-frozen` is never moved or deleted. The only new
tag allowed is `v14-engine-frozen-2`, made by the loop manager in step B and only if every re-freeze condition in
SUMMARY.md "Drew's rulings, Dec 11" holds. Builders and reviewers create no tags. The bundle may change in job S30 by the
one added field `base_pooled` only.

## Round 7 step B (Drew, Dec 11): bundle
Jobs TODAY and SCALE may add bundle fields (`settings.today_scale`; `strike_rate_shared`, `grades.g_ball_shared`) and
nothing else; every other field stays byte for byte.
