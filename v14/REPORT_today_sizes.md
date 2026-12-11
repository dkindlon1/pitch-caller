# V1.4 round 7, report T2: how much should today's results count? (REPORT)

> Drew, Dec 11, ruling 2, word for word:
> 2. Count today's results more than the measured size. Drew picks the size from your examples. Don't build this yet (see
> step A).
>
> and from step A:
>
> Report only, no engine change, for ruling 2: a small table of how today's results move a pitch's strike chance under
> three sizes:
>   - the measured size (today)
>   - 2× the measured size
>   - today's blended rate counted one-for-one
> Rows: 2 of 8, 4 of 10, 13 of 17, 6 of 20 and 25 of 30, for a fastball and a curveball, at 0-0 and 3-0. Add how many
> plain and real-game calls each size would change.

**Report only. Nothing in the engine, tests, contract, bundle or bench page changed.** Engine and bundle are START's
(`bd2a4a70`, job 10o's engine). The larger sizes were tried with copies of the bundle, kept outside git.

## Answer first

The three sizes: **measured** (what the 2022-23 data gives, today's number), **2x** (twice that) and **one-for-one** (today's
blended rate moves the pitch's ball chance by the whole gap to the pitch type's average, on the log-odds scale). "Blended"
= today's strikes plus 4 average pitches, divided by today's pitches plus 4. That way a small sample can't swing it.

### Table 1: strike chance (%) with today's record, change in points vs no results

Plain pitcher (no grades, no history), plain hitter, nothing else today. Strike chance = 1 - ball - hit by pitch, at
intent strike.

**Fastball, 0-0** (no results today: 56.0%)

| Today | Blended | Measured | 2x | One-for-one |
|---|---|---|---|---|
| 2 of 8 | 36.4% | 51.5 (-4.5) | 47.7 (-8.2) | 45.6 (-10.3) |
| 4 of 10 | 45.5% | 53.2 (-2.7) | 50.7 (-5.2) | 49.2 (-6.7) |
| 13 of 17 | 73.2% | 59.4 (+3.4) | 63.0 (+7.0) | 65.4 (+9.4) |
| 6 of 20 | 34.9% | 51.2 (-4.8) | 47.3 (-8.7) | 45.1 (-10.9) |
| 25 of 30 | 80.5% | 61.7 (+5.7) | 67.8 (+11.8) | 71.9 (+15.9) |

**Curveball, 0-0** (no results today: 48.3%)

| Today | Blended | Measured | 2x | One-for-one |
|---|---|---|---|---|
| 2 of 8 | 34.5% | 45.0 (-3.3) | 42.3 (-6.0) | 40.8 (-7.5) |
| 4 of 10 | 43.8% | 46.6 (-1.7) | 45.1 (-3.2) | 44.1 (-4.2) |
| 13 of 17 | 72.1% | 52.3 (+4.0) | 56.7 (+8.4) | 59.9 (+11.6) |
| 6 of 20 | 33.9% | 44.9 (-3.4) | 42.1 (-6.1) | 40.6 (-7.7) |
| 25 of 30 | 79.8% | 54.5 (+6.2) | 61.7 (+13.4) | 66.8 (+18.5) |

**Fastball, 3-0** (no results today: 55.5%)

| Today | Blended | Measured | 2x | One-for-one |
|---|---|---|---|---|
| 2 of 8 | 36.4% | 51.1 (-4.4) | 47.4 (-8.2) | 45.3 (-10.2) |
| 4 of 10 | 45.5% | 52.8 (-2.7) | 50.3 (-5.2) | 48.8 (-6.7) |
| 13 of 17 | 73.2% | 58.9 (+3.4) | 62.5 (+7.0) | 65.0 (+9.4) |
| 6 of 20 | 34.9% | 50.8 (-4.7) | 46.9 (-8.6) | 44.8 (-10.8) |
| 25 of 30 | 80.5% | 61.2 (+5.7) | 67.4 (+11.9) | 71.5 (+16.0) |

**Curveball, 3-0** (no results today: 59.1%)

| Today | Blended | Measured | 2x | One-for-one |
|---|---|---|---|---|
| 2 of 8 | 34.5% | 55.1 (-4.0) | 51.6 (-7.5) | 49.6 (-9.5) |
| 4 of 10 | 43.8% | 57.1 (-2.0) | 55.2 (-3.9) | 54.0 (-5.1) |
| 13 of 17 | 72.1% | 63.6 (+4.5) | 68.3 (+9.2) | 71.4 (+12.4) |
| 6 of 20 | 33.9% | 55.0 (-4.1) | 51.4 (-7.7) | 49.3 (-9.8) |
| 25 of 30 | 79.8% | 66.0 (+7.0) | 73.2 (+14.2) | 77.8 (+18.7) |

How to read it: at the measured size a fastball going 25 of 30 today gains about 6 points. At 2x it gains about 12, and at
one-for-one about 16. The blended rate itself (80.5%) is not the strike chance. Even one-for-one only moves the pitch part
of the way there, because the count still matters (one-for-one moves the log-odds by the full gap, not the percentage).

### Table 2: 3-0 strike measure (this picks the 3-0 / 3-1 pitch), FB vs CB, grades equal

With no results today both pitches have the same measure (55.5), and the curveball is called (a tie goes to the higher HS
count-table strike chance at 3-0, curveball 59.1 vs fastball 55.5). "Both have it" = both pitches have that record today.
"Only FB" = only the fastball has that record and the curveball has thrown nothing today (and the other way round).

| Today | Size | FB | CB | Both have it | Only FB | Only CB |
|---|---|---|---|---|---|---|
| 2 of 8 | measured | 51.1 | 51.8 | CB | CB | FB |
|  | 2x | 47.4 | 48.5 | CB | CB | FB |
|  | one-for-one | 45.3 | 46.6 | CB | CB | FB |
| 4 of 10 | measured | 52.8 | 53.6 | CB | CB | FB |
|  | 2x | 50.3 | 51.8 | CB | CB | FB |
|  | one-for-one | 48.8 | 50.7 | CB | CB | FB |
| 13 of 17 | measured | 58.9 | 59.9 | CB | FB | CB |
|  | 2x | 62.5 | 64.6 | CB | FB | CB |
|  | one-for-one | 65.0 | 67.8 | CB | FB | CB |
| 6 of 20 | measured | 50.8 | 51.7 | CB | CB | FB |
|  | 2x | 46.9 | 48.3 | CB | CB | FB |
|  | one-for-one | 44.8 | 46.4 | CB | CB | FB |
| 25 of 30 | measured | 61.2 | 62.4 | CB | FB | CB |
|  | 2x | 67.4 | 69.7 | CB | FB | CB |
|  | one-for-one | 71.5 | 74.4 | CB | FB | CB |

**On these rows, no size changes which pitch is called at 3-0.** A bigger size widens the gaps but keeps their order. With
the same record the curveball always wins, because the same record is further above or below its lower average (53.4% vs
59.1% for the fastball). A size changes a 3-0 / 3-1 pick only when two pitches have *different* records today. That
happens in the games below.

### Calls changed in whole games (job 10o's games, START's engine and bundle playing)

| Games | Calls | 2x changes | One-for-one changes |
|---|---|---|---|
| World P (plain) | 182,126 | 20,440 (11.2%) | 29,338 (16.1%) |
| World R (real) | 184,161 | 21,332 (11.6%) | 30,996 (16.8%) |

| Games | Where | 2x | One-for-one |
|---|---|---|---|
| P | 3-0 / 3-1 or bases loaded with 3 balls (8,762 calls) | 954 | 1,265 |
| P | the pitch changed (of all changes) | 18,770 | 26,899 |
| R | 3-0 / 3-1 or bases loaded with 3 balls (10,122 calls) | 1,042 | 1,316 |
| R | the pitch changed (of all changes) | 19,327 | 28,106 |

**By count** (calls changed / calls at that count)

| Count | P 2x | P one | R 2x | R one |
|---|---|---|---|---|
| 0-0 | 4,429 / 48,600 | 6,459 | 4,614 / 48,600 | 6,808 |
| 0-1 | 2,506 / 20,968 | 3,650 | 2,582 / 20,864 | 3,789 |
| 0-2 | 837 / 10,240 | 1,261 | 890 / 10,031 | 1,339 |
| 1-0 | 2,548 / 21,139 | 3,655 | 2,787 / 21,195 | 4,065 |
| 1-1 | 1,734 / 17,464 | 2,542 | 1,842 / 18,084 | 2,751 |
| 1-2 | 1,939 / 14,666 | 2,768 | 1,683 / 14,094 | 2,486 |
| 2-0 | 1,353 / 8,139 | 1,866 | 1,500 / 8,789 | 2,106 |
| 2-1 | 1,370 / 10,176 | 1,995 | 1,561 / 10,879 | 2,266 |
| 2-2 | 1,641 / 12,688 | 2,321 | 1,712 / 12,726 | 2,531 |
| 3-0 | 380 / 3,199 | 521 | 399 / 3,489 | 501 |
| 3-1 | 574 / 5,563 | 744 | 597 / 6,014 | 749 |
| 3-2 | 1,129 / 9,284 | 1,556 | 1,165 / 9,396 | 1,605 |

Bases loaded at 3-2 (World R only; World P is always nobody on): 619 calls, 2x changes 46, one-for-one 66. These are
included in the "3-0 / 3-1 or bases loaded with 3 balls" row.

About 1 call in 9 changes at 2x and 1 in 6 at one-for-one. Most changes switch the pitch, not just the target. Where today
picks the pitch outright (3-0, 3-1, bases loaded with 3 balls) about 1 call in 9 (2x) or 1 in 7 to 8 (one-for-one) changes.
The game totals differ a little from job 10o's (182,516 / 184,981). The reason: job 10o's games were played by job 10n's
engine, and these by job 10o's (START), whose fewer early chase calls send some games down other paths. The games, seeds
and machinery are the same.

### Recommendation (the loop's own, not a ruling)

**The loop's own view: if you want today's results to count more, use 2x.** It roughly doubles how far a hot or cold pitch
moves (25 of 30: +12 points instead of +6) and changes about 1 call in 9. One-for-one changes 1 in 6 and moves a pitch up
to 18 points on one day's sample. Plainly: **the measured size is what the 2022-23 data supports. Anything larger is a
coaching choice**, not something the data shows.

## Decided by the loop

1. **Reading of "one-for-one"** (flagged: it touches calls, but only if Drew picks that size). Open: what "today's blended
   rate counted one-for-one" means as a number. Chosen: `p2_ball` = -1. The ball log-odds move by the full difference
   between logit(blended rate) and logit(the kind's average), with the blend, pseudo-count 4 and clip unchanged. Why: it
   is the loop manager's reading in the prompt (section 2), and it keeps piece 2's form exactly
   (`app/engine_v14.js:491-500`, `:514`). The other reading (set the strike chance to the blended rate) would replace the
   count table rather than adjust it. That is not piece 2's form.
2. **2x = exactly twice the bundle's number** (-0.7504631020037806; the prompt's -0.7505 is that rounded).
3. **The plain pitcher and hitter of Table 1/2** (no effect on any call). Arsenal Fastball (FB) + Curveball (CB), no grades,
   no history. Hitter with no grades or history and **no lineup slot**, so his group is "any" (ratio 1) and the strike
   chance is exactly the HS count table plus piece 2. No on-deck hitter. Nobody on, 0 outs, 3rd inning, tie. Today's
   record = that many pitches of that kind in the log, strikes as "called", the rest "ball", thrown to another hitter (so
   pieces 4 and 6 are 0). Closest to `v14/job9/cases.js` (its `today()` helper and `h-earlier` hitter).
4. **"Which would be called if each had that record"** (no effect on any call). Shown three ways: both have it (the literal
   reading), only FB, only CB. The pick is the engine's own `call_v14` at 3-0, seed 1, no coach choices.
5. **The bundle-variant method** (flagged: it is how calls were counted). Each variant is START's bundle with only
   `pieces.p2_ball` changed and the hash recomputed with `v14/bundle/build.py` `bundle_hash`, written as
   `v14/job10n/pooled.py` writes it (`v14/today2/variants.py`). Files are in
   `$PITCHIQ_DATA/fits/v14/today2/bundle_{measured,2x,one}.json`, never in `app/`. The measured variant is byte for byte
   START's bundle file (hash 505f1228...). 2x hash d26cdf9c..., one-for-one hash 021c5b3e.... Each loads through the
   engine's own hash check.
6. **Which games**: job 10o's World P (tasks 0-17) and World R (tasks 18-107), not its two-fastball games (E3). The prompt
   names only P and R.
7. **"Where today picks the pitch"** = count 3-0 or 3-1, or bases loaded with 3 balls (3-0, 3-1, 3-2). That is the rule of
   contract 4.2a / revision 23-24 (no pitch-around in the games).

## Checks (`v14/today2/PASS_RULES.md`, committed with the scripts before any was run)

1. Variants: input is START's file, round-trips byte for byte; measured variant is START's file byte for byte; each
   variant differs only in `p2_ball` and `hash`: **holds** (`v14/today2/variants.json`).
2. Every variant loads with the engine's `load_bundle`: **holds** (every script loads all four).
3. Table: 108 strike chances from `explain()` equal the direct computation from the bundle (largest difference 0); 3-0
   measures likewise (0); all 48 engine 3-0 calls asked are the pitch with the higher measure: **holds**
   (`v14/today2/table.json`).
4. Measured size on the variant path reproduces START in every game state: 0 calls changed, 0 results differing in any
   field (P 182,126 states, R 184,161): **holds** (`v14/today2/games.json`).
5. Serial equals parallel: tasks 0, 9, 17 (World P) and 18, 62, 107 (World R) run serially give part files with the same
   sha256 as the parallel run (6 of 6): **holds** (`v14/today2/games.md`).
6. `git diff bd2a4a70 -- app docs/SPEC_v14_output_contract.md` is empty (no output, run after the last output was
   written), and the guard prints `0 failures` (below): **holds**.

Guard, `python tests_guard_2026.py` (run at `51c653b5`, before the scripts ran):
```
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```
No engine test run: nothing in `app/` changed.

## Files

`v14/today2/`: `PASS_RULES.md`, `variants.py`, `common.js`, `table.js`, `games.js`, `games_summary.js` (scripts, commit
`51c653b5`); outputs `variants.json`, `table.json`, `table.md`, `games.json`, `games.md`. Part files and bundle variants are
in `$PITCHIQ_DATA/fits/v14/today2/`. HS data: none read. The only numbers used are the bundle's (2022-23).
