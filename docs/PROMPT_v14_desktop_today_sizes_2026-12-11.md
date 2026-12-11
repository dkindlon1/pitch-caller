# V1.4 round 7, report T2: how much should today's results count? (ruling 2, report only)

Written by the loop manager on Dec 11, 2026, from Drew's ruling 2 of Dec 11 (`v14/loop/SUMMARY.md` "Drew's rulings, Dec
11"). **Report only: no engine, test, contract, bundle or bench-page change.** It runs on the engine after jobs 10n (S30)
and 10o (CH0). Drew picks the size from this report; job TODAY builds it later.

## 0. Where and how

Worktree `C:/dev/pc-v14`, branch `feat/v14-partner`, `PITCHIQ_DATA=C:\dev\pitchiq-data-final`, HARD_LIMITS with loop
rules A and B, commit as Claude, push, no tags, nothing under `app/` or `docs/SPEC_*` changes, HS 2022-2023 only, 22
workers with the 48 GB guard and fixed seeds. Scripts and outputs under `v14/today2/`; report `v14/REPORT_today_sizes.md`.
Commit the scripts before running them. Any bundle variant lives under `"$PITCHIQ_DATA/fits/v14/today2/"`, never in `app/`.

## 1. Drew's ruling (copy word for word into the report)

> 2. Count today's results more than the measured size. Drew picks the size from your examples. Don't build this yet (see
> step A).

and from step A:

> Report only, no engine change, for ruling 2: a small table of how today's results move a pitch's strike chance under
> three sizes:
>   - the measured size (today)
>   - 2× the measured size
>   - today's blended rate counted one-for-one
> Rows: 2 of 8, 4 of 10, 13 of 17, 6 of 20 and 25 of 30, for a fastball and a curveball, at 0-0 and 3-0. Add how many
> plain and real-game calls each size would change.

## 2. The three sizes (the loop manager's reading; list under "Decided by the loop", flagged)

Today's term is piece 2: `x2 = logit((s + 4m) / (n + 4)) - logit(m)` (m = the kind's average strike rate, 4 =
`today_pseudo`), added to the ball log-odds times `p2_ball` (measured: -0.3752). The three sizes are `p2_ball` = -0.3752
(measured), -0.7505 (2x) and -1 ("counted one-for-one": the ball log-odds move by the whole difference between today's
blended strike rate and the kind's average, on the log-odds scale). Nothing else changes (the blend, the pseudo-count 4,
the clip).

## 3. The table

For each row (2 of 8, 4 of 10, 13 of 17, 6 of 20, 25 of 30), each kind (Fastball, Curveball) and each count (0-0, 3-0):
- the blended rate `(s + 4m) / (n + 4)` (for reference);
- the strike chance (1 - P[ball] - P[hbp]) with no today's results, then under each size, and the change in points.
Strike chance = the engine's own chances at intent strike for a plain pitcher (no grade, no history), a hitter with no
grades or history, nothing else in the log: the HS count table by kind plus piece 2 (use `explain()` on a built situation
and check it against a direct computation from the bundle).
A second small table at 3-0 only: the same rows on job 10n's strike measure (the pooled table, which decides the 3-0 /
3-1 call): the measure under each size, and which of FB or CB would be called if each had that record (grades equal).
Keep both tables short and readable on a phone.

## 4. Calls changed

Play World P (plain) and World R (real game situations) exactly as job 10o's games do, with the current engine and bundle
playing the games (START). For each larger size, ask the current engine with a bundle variant (`pieces.p2_ball` set to
that size, hash recomputed; nothing else changed) for its call on the same states and seeds. Report calls changed (pitch,
intent or spot) of the total for 2x and for one-for-one, by count, and how many of them are at 3-0 / 3-1 or bases loaded
with three balls (where today now picks the pitch). Check that the measured size on the variant path reproduces START
exactly (0 changed), and one serial-vs-parallel equality check.

## 5. Report `v14/REPORT_today_sizes.md`

Answer first: the two tables, the calls-changed numbers, then a recommendation **marked as the loop's own** (which size,
in one or two plain sentences, and why; say plainly that the measured size is what the 2022-23 data supports and anything
larger is a coaching choice). Then "Decided by the loop" (the reading of "one-for-one", the plain pitcher and hitter, the
bundle-variant method; flag what touches a call). Guard output pasted (no engine test run needed: nothing in `app/`
changes; show `git diff START -- app docs/SPEC_v14_output_contract.md` is empty).

Return: commit ids, the answer section, and anything you could not do.
