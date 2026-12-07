# V1.4 loop summary (Dec 7, 2026)

**One job is done (C, job 10e, measuring). Five are parked at the planning step, each waiting on your answer. No
engine code and no bundle changed: `app/` and `v14/bundle/` are identical to the start (c2e02688).** Final run on the
last commit: `python tests_guard_2026.py` -> `0 failures`; `node app/engine_v14_test.js` -> `ALL TESTS PASSED`.

## DONE
- **C. Job 10e, measuring only** - build `f19789d4`, fixes `515bf5de`, `da14e1e1`. Three clean reviews in a row, the
  last two on the final commit. Report `v14/REPORT_job10e.md`, read-through `v14/READTHROUGH_job10e.md`.
  Its numbers are for the engine before job 10d and the bundle before the refit.
  Plain situations / real 2022-23 game situations:

  | | Filter on | Filter off |
  |---|---|---|
  | 3-2 is a single sure call | 82.8% / 77.0% | 75.0% / 71.1% |
  | 3-2: only one pitch kind can come out | 93.8% / 91.2% | 86.5% / 86.0% |
  | Guesser who knows count and last pitch, all pitches | 77.8% / 73.1% | 75.4% / 72.8% |
  | Same guesser, first pitch of an at-bat | 81.8% / 78.3% | 62.9% / 59.9% |
  | Same guesser, pitch 2 onward | 76.3% / 71.2% | 79.9% / 77.3% |
  | All calls: only one pitch kind can come out | 89.5% / 87.6% | 66.4% / 63.9% |

  Turning the filter off changes the pitch or intent in 16.5% / 19.9% of calls. Read-through: rows 13, 15, 31 differ
  from job 9c now that every row has an at-bat log; rows 15, 31, 33, 34, 35, 36, 39, 40, 41 differ with the filter
  off; rows 31 and 32 show a walk option.

## PARKED, and why
Each stopped at planning because the plan needed a choice your rulings do not settle. Draft prompts are written for
the recommended option and are in `docs/PROMPT_v14_desktop_job10*_2026-12-07.md`.

| Job | Why parked | Questions |
|---|---|---|
| A. Job 10c part 2, base refit | What the rebuild re-measures; the forecast check's prediction formula; a zero cell inside the check | A1-A3 |
| B. Job 10d, engine fixes | Where a call's "own aim" comes from; which label wins; setup 1's finish wording off-spot | B1-B3 |
| C. The filter question (job done) | Yours to rule, by design | C1 |
| D. Tag pooling (job 10f) | Five choices that change bundle numbers | D1-D5 |
| E. Late on the fastball (job 10g) | Job 1 measured two season numbers, never one | E1 |
| F. Hitter grades (job 10h) | Eye is already built as contract 2.1a is written; "the measured HS spread between hitters" would be a different thing | F1-F2 |
| G. Blind set and app hookup | Not started; needs you | - |

## Open questions, in order of what they block
Full entries (options, what each changes, evidence, the loop's recommendation) are in `DECISIONS_NEEDED.md`.

1. **B1-B3 (job 10d).** Blocks the engine fixes, and through them a useful filter ruling: job C's numbers have no
   missed-pitch brake and no "aim fits" test. B2 and B3 change labels only; B1 changes calls only for tagged pitchers.
   The brake, the three cuts and the typo need no ruling. Recommended: B1 keep revision 16's starting spot; B2 door
   first; B3 job 9's sentence with no height.
2. **A1-A3 (base refit).** Blocks the refit. A1 changes calls (base table only, or everything re-measured); A2 and A3
   change only whether the forecast check passes. Recommended: base table only; exact expected extra log loss with
   fit-season counts; leave a zero cell's pitches out and list them.
3. **E1 (late on the fastball).** Blocks job 10g. Options differ in the third decimal. Recommended: job 1's fit of
   the piece alone on both seasons. Note the sign: the piece LOWERS the off-speed whiff chance on the next pitch.
4. **D1-D5 (tag pooling).** Blocks job 10f. Only rows 34, 36, 41, 42 of the read-through can change.
   Recommended: a on all five.
5. **F1-F2 (hitter grades).** Blocks nothing today: Eye already works as 2.1a says. Rule only if you want a new
   between-hitter size. Eye's size today is about one point of ball chance.
6. **C1 (the filter).** Recommended: keep the filter until job 10d lands and job C's scripts are re-run.

Jobs A and E both rebuild the bundle's first stage, and every draft checks its starting hashes. Whichever lands
first, the other drafts are re-checked against the new HEAD before they are built.

## Rows for you to grade (reviewers' remarks are proposed only)
- Row 13 (3-2, bases loaded, 2 outs, tie 7th): changeup strike, the only close call; changeup 2 of 4 today, fastball
  11 of 19. Three reviewers proposed "doubtful".
- Row 31 (3-0, winning run on third): the filter makes it a 100% changeup strike, not a mix. Proposed "doubtful".
- Row 15: finishing a setup outranks going back to the missed slider, so the row no longer tests its title.
- Labels that do not fit their call: rows 28, 41, 26 and ten "fastball in" rows with no such spot (job 10d).

## Flagged by reviewers and not fixed
Nine minor points on job C, in `OPEN_MINORS.md`. The one that matters: a re-run of job C's scripts with a new
engine or bundle would overwrite `v14/READTHROUGH_job10e.md`, and the output headers record no file hashes. Job D's
draft prompt fixes this before any re-run; it must be fixed before a re-run after jobs A or B too.

## Things the loop did on its own judgment (overrule if wrong)
- Job C's measuring choices (engine-made at-bat logs, nine right-handed pitchers, two kinds of game, the guesser's
  back-off order, sample sizes, seeds) are the loop's, listed in `v14/REPORT_job10e.md` section 3.
- Job C ran before jobs A and B because they were parked; its scripts re-run unchanged on a new engine or bundle.
- Jobs E and F were planned at the same time (planning only).
- Two planners saw numbers while reading committed reports: three tag-pair values from job 8 (job D), and the three
  lineup-group ball ratios from job 2 (job F). Neither ran anything.

## Where things are
- State, log, rulings, questions: `v14/loop/` (STATE.md, LOG.md, RULINGS.md, DECISIONS_NEEDED.md, OPEN_MINORS.md).
- Job C's outputs: `v14/job10e/pre10d_prerefit/`; large files outside git in `C:\dev\pitchiq-data-final\fits\v14\job10e\`.
- Everything is pushed to origin feat/v14-partner. Nothing touched main, tags, production, Supabase or app/engine.js.
