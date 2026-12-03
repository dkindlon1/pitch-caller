# V1.4 core engine, stage 1: report (Dec 2)

Prompt: `docs/PROMPT_v14_desktop_core1_2026-12-02.md`. Branch `feat/v14-partner`. Python only; the JS twin is stage 3.

**What happened, in short:**
- `call_v14` is built beside V1.3 and returns the full output contract.
- Every count game now converges exactly, including for sharp hitters.
- Every hard check passes, and taps are well inside Drew's limits.
- The graded rows drop from 96 to 72. Almost every changed row traces to a ruling Drew made on Dec 2 or to the new
  location rule. The list is below.
- HS usage is far off real HS usage. The cause is the new HS fit itself, not a wiring bug. **That needs Drew.**

No V1.3 file was edited (`engine.py`, `app/`, `web/lib`, `data_tables/`, `readthrough/`). Nothing was tuned to the graded
rows. Nothing touched production, main or tags. No 2026 data was read.

## What's built

`v14/core/` (Python reference). `call_v14(arsenal, situation, opts)` returns the contract in
`docs/SPEC_v14_output_contract.md`: pick, alt, mix, targets, why (line, mixing, decided_by_rule, terms), limits, beliefs,
diag.

| File | What it does |
|---|---|
| `base.py` | Loads V1.3's `engine.py` as a private in-memory copy, with 10 counted text patches applied in memory. The file on disk is untouched, and V1.3 runs unchanged in the same process. Before the V1.4 tables go in, the copy equals V1.3 exactly (max difference 0.0 over 200 random calls). |
| `world.py` | Turns the desktop fits (`$PITCHIQ_DATA/fits/v14/`) into engine tables at load time. The one derived file is cached in `fits/v14/core/`, keyed by the sha256 of every input. |
| `calls.py` | The 11 targets. Each broad area is aimed at its centre, so the miss is counted once. |
| `effects.py` | Group 1 and Group 2 terms. Each is a named node shift or a run cost. |
| `solver.py` | Solves each count game exactly. |
| `call.py` | Fill, limits, the at-bat table, the root call, Drew's limits, the why line, the output. |
| `adapter.py`, `run_v13_checks.py` | Run V1.3's graded rows and hard checks on V1.4, unchanged. |
| `check.py` | Solver sweep, sharpness fit, usage check, bench, graded rows. Results are in `results/`. |

`v14/props.py` and `v14/gates.py` take `--engine v14`. V1.3 stays the default.

**How the call is made:**
1. **Outcomes,** once per at-bat, into flat arrays.
2. **Hard rules,** as weights inside the solve.
3. **The at-bat,** by backward induction over the 12 counts × what the hitter has seen (belief option b).
4. **The root call,** with this pitch's terms. Then Drew's read limits are measured and enforced.
5. **The output.**

**The solver** (item 2) replaces the damped iteration with Newton's method on the equilibrium, with a line search.

| Hitter sharpness | Count games | Not converged | Worst residual | Newton iterations (median / max) |
|---|---|---|---|---|
| low (1/0.03) | 7,500 | 0 | 4.5e-12 | 5 / 11 |
| mid (1/0.010) | 7,500 | 0 | 6.6e-12 | 6 / 18 |
| high (1/0.003) | 7,500 | 0 | 2.5e-11 | 7 / 25 |
| the prior (1/0.1) | 7,500 | 0 | 9.3e-13 | 4 / 8 |

- The states: 100 per sharpness value (10 arsenals × 5 levels, random counts, bases, landing records and reads).
- The damped fallback was never used. The spike's failures (residual up to 0.013) are gone.
- Solve time per call: median 105–131 ms, worst 250–368 ms (Python).

## New vs borrowed pieces

| Piece | Source |
|---|---|
| HS count rates | **New:** model C (pitcher-controlled), pooled over kinds with real HS usage, plus the cross-level borrowing. They enter as V1.3's mean-preservation shifts, re-solved through the engine (converged to 3e-13). |
| HS kind × count | **New:** V1.4's kind multipliers. They are applied as residuals on the engine, because V1.3's zone model already has its own off-speed landing penalty and would otherwise count it twice. The engine now reproduces the fit's kind ratios. |
| HS velocity | **New:** model C's velocity coefficients through the stack |
| HS "landed so far today" | **New:** slopes by node × kind × count group (Group 1). At other levels it is borrowed × 0.5 (Group 2 there). |
| College count rates | **New:** D1 / D2 / D3 pitcher-controlled tables, plus the cross-level borrowing (shifts up to 0.32 logit, D3) |
| Wild pitch / passed ball | **New:** MLB height × kind rates, from the target's height under V1.3's miss model. College: measured totals and catcher, MLB height shape shrunk. HS: D3's total and catcher, halved (borrowed, labelled). Replaces V1.3's flat 0.12 / 0.04. |
| Group 1 sizes | **New:** pre-registered fit-season estimates |
| MLB count tables | Borrowed from V1.3 (no V1.4 refit yet) |
| Zone, shape and tunnel terms; landing / miss model; in-play run values; familiarity; matchup memory; timing surprise; `RHO_L` = 0.6 at HS | Borrowed from V1.3 |
| Humility | Borrowed: V1.3's base temperature, 0.010 × run scale, without V1.3's count patches. Pending G3 / G7. |
| Two-level humility | Within a pitch, targets use T / 3 (V1.3's location / call window ratio, borrowed). Without it, a pitch's share split across its 5 overlapping broad areas, and the pick was often near 10%. |
| Removed | The repetition penalty, the big-spot switch, V1.3's timing / crowding bonuses and its wild-today landing shift (V1.4 terms replace them), the floors, caps, credits and tie-break |

**Group 1 terms in, at their measured size:** doubling up, second fastball in a row, late on the fastball (stay hard),
went back after a whiff, away from the side he hit hard, front / back door, count path at 3-2 (MLB / HS), 2-2 attack, 0-2
HBP, landed so far.
- The 2-2 term adds the measured run gap only where the model charges less than the data does.
- Runner on 3rd K / popup comes through the run values; no extra term.
- The tunnel to his fastball works only when release offsets are entered (Group 2 at every engine level).
- At levels that can't measure a term, it is borrowed × 0.5 and falls under the Group 2 limits.

**Group 2 terms (0.15 logit, "logic, unproven"):** crossover, crowding → fastball in, out front on off-speed, swing path,
plus pitch vs the opposite side, up then down, hard in / soft away, climb the ladder, edge then expand, no sinker after a
changeup, mashed.
- The engine measures each with and without and shrinks it so it moves no call's odds more than 1.5×.
- All Group 2 terms together: at most 2×.

**Group 3: none in.**

**Drew's limits:**
- **One tap:** the engine measures each read with and without it, and shrinks the read so it moves the mix at most 15
  points and never takes a call to 60%.
- **The 3-0 lean and not landing:** each is a smooth 50% → 80% ramp on today's strike-rate posterior. One more pitch of
  evidence may change the pitch's weight by at most 15 points ÷ its unrestricted share.

**Broad targets:**
- The miss is counted once.
- Both chase spots are offered for every pitch: the other chase is V1.3's chase model with its height flipped.
- Exact spots stay only where they beat every containing broad area by one location-humility unit.
- **How often:** in the 98 rows, exact spots take a mean 30% of the mix (median 5%). Down-and-away is the pick in 38 rows,
  mostly off-speed. V1.3 put 41% on corners.

## Scoreboard vs V1.3 (`v14/results/scoreboard_v14core1.json`)

| Gate | V1.3 baseline | V1.4 core 1 |
|---|---|---|
| G1 hard checks | FAIL (hit hard once) | **all pass** (hard foul, hit hard once / twice, no chase 3-0 / 3-1, 2-2 / 3-2 adaptation) |
| G1 graded rows | 96/98 | **72/98**. Hard-rule rows with a Not share: A4, C6 (chase at 2-2, see below). |
| P1 landing order | dip 2.6 | **FAIL:** 2 ladders, dip 3.9 (HS 1-2) |
| P2 one tap (15 pts / 60%) | 121 over, worst 76 pts (measured at the old 30-pt limit) | **pass:** 0 over, worst 10.8 pts |
| P3 cliffs / P7 evidence step | 23 cliffs, worst 50 pts | **12, worst 23 pts** |
| P4 hard rules | pass | **pass** (chase at 3-0 / 3-1 exactly 0; shake-offs never return). Chase at 2-2 max 0.06%, now soft. |
| P5 well-formed | pass | **pass** |
| P6 ranked list | (new) | **pass**, 18 of 18 |
| G2 / G3 / G4 | pending | pending |
| G5 pace (node) | 1,253 ms | pending (stage 3) |
| G6 engineering | pass | **pass:** V1.3's files and parity untouched (run with `PYTHONUTF8=1`; see the notes) |

**Python speed** (serial, one thread, cold every call, worst of 6 counts × 3 repeats, the spike's worst states):

| Pitches | Worst call |
|---|---|
| 4 | 285 ms |
| 6 | 344 ms |
| 8 | 463 ms (fill 230, solve 215) |

The spike's Python was 343 ms. V1.4 adds two passes per game (exact spots, evidence limits) and the guard re-solves.

## Properties that fail, and why
- **P1 (HS 1-2, slider 3 → 4 of 9; curve 5 → 6 of 9 with two pitches): from the data.** V1.4's landed-so-far slopes say
  that with two strikes, hitters swing more at a pitch that's been landing and whiff a little less, so its two-strike
  value dips. That is the measured effect, not a bug. Drew: keep P1 strict, or allow it at two strikes?
- **P7 (12 steps over 15 points, worst 23, all at the not-landing threshold, 2 → 3 of 9):** each step is the rule's own
  weight change (held to about 15 points) plus the pitch genuinely getting better as it lands (V1.4's landed-so-far
  effect, about 8 more). Sharing one 15-point budget between the two is a stage-2 fix.
- **Score +1 run late:** 23 points at HS 3-1 (limit 20). HS 3-1 sits on a knife edge between the fastball and the curve
  or slider (below).

## The 98 graded rows: what changed and why

72 pass (V1.3: 96). 35 rows changed pass / fail or top pitch. Grouped by reason:

| Rows | V1.3 → V1.4 | Main reason |
|---|---|---|
| A3, A4, C6 (hard rows) | chase 0 → 0.0–9% at 2-2 | **Drew made 2-2 soft (Dec 2).** Chase at 2-2 is priced by the measured L9 cost, not banned. These rows encode the old hard rule: **regrade.** |
| F5 | CH down-away 0 → 19% | **"Fouled straight back" is Group 3 (Drew dropped it).** Regrade. |
| I4 | FB middle 0 → 30% | **Mashed is now evidence with a small weight** (Drew), no longer a block. Regrade, or confirm. |
| B7, C7, E6 | not-landing pitch 0 → 10–26% | Not landing is now a smooth posterior with Drew's per-pitch evidence limit. With 6–8 pitches seen (CH 2/8, CB 1/6), it isn't fully on yet. E2 (SL 2/9) went from about 20% to 0.1%. Drew: is this the speed you want it to switch on? |
| D2, D9, H3, F7, C5, J7, S1f, S6f, S7f, N2f | exact corner / setup share under the bar | **The location ruling:** broad areas by default, so rows that ask for down-away or another exact spot get less. The setup floors (S1f, S6f, S7f, N2f) leaned on V1.3's flat setup credits; setups are now small Group 2 terms. |
| F6, H4 | FB up-away / in 24–25% → 1–3% | **Read sizes:** V1.3's late-fastball and crowding credits were sized on these rows. V1.4 uses the measured late-fastball effect (small: −0.03 to −0.13 logit) and a Group 2 crowding nudge, so the reads barely move the call. |
| I2 | CH down-away 50% → 31% | V1.3's plus-pitch credit gone (now a Group 2 nudge); slider and changeup now split |
| A6, B8 (HS) | FB 72% → 33% at 3-1; FB 36% → 24% at 0-0 | **The HS model** (below) |
| A2, E2 | FB 72% → 58–62% at 3-1 / 2-0 | More changeup in the hitter's counts: the model, no floor |
| B6, D7, D10, G3, J5, S3n, S9f, S9n (pass both); P7 (fail → pass) | top pitch changed, still acceptable | The mix changed without changing the grade |

Full per-row detail: `v14/core/results/rows.json` (V1.3 top calls, the V1.4 pick, alt, why line and terms).

## Real-usage check (typical days, no landing edge)

V1.4 / real fastball share. Real usage is from `usage_by_count_v14.json`. College has no pitch types in its data, so it
is compared with Single-A. A flag means more than 15 points off.

| Level | 2-0 | 3-0 | 3-1 | Other counts flagged |
|---|---|---|---|---|
| MLB | .70 / .72 | 1.00 / .95 | .80 / .78 | 3-2 (.41 / .62) |
| D1 | .79 / .80 | 1.00 / .94 | .82 / .85 | 3-2 |
| D2 | .78 / .80 | 1.00 / .94 | .81 / .85 | 3-2 |
| D3 | .80 / .80 | 1.00 / .94 | .82 / .85 | 3-2 |
| **HS** | **.61 / .87 ⚑** | 1.00 / .92 | **.42 / .90 ⚑** | every count but 3-0 and 0-1 |

- MLB and college match real usage in the hitter's counts within 3 points.
- With two strikes, the engine uses about 12–20 points fewer fastballs than real pitchers at every level (3-2 by 21–28).
- **HS is the big gap.** I checked the wiring: the engine reproduces V1.4's HS fit kind ratios exactly. The fit itself
  says that at 3-1, at the average pitcher, a breaking ball gets about 1.4–1.6× the fastball's called strikes and about
  0.75× its balls in play, at the same ball rate. So the model prefers it.
- Real HS pitchers throw 90% fastballs there. Likely reasons:
  - same-day selection the model can't see (B1 flagged this at 3-0);
  - hitters taking breaking balls because they expect fastballs, which would change if pitchers really threw 58% of them.
    The adaptive hitter barely moves this at any sharpness.
- **Per Drew's rule, this comes to him; it isn't tuned.**

## Hitter sharpness
- One stated prior per level, picked by matching the engine's fastball share by count to real usage. The graded rows
  were not used.
- **Range tried:** x = 0.1 … 0.002 (sharpness 1/x per run scale).
- **The value: x = 0.1 (sharpness 10) at every level.** That is the dull end of the range, and the loss is nearly flat
  (MLB 0.0090 at x = 0.1 vs 0.0127 at 0.02; HS flat).
- So real usage doesn't pin sharpness in this engine either, the same finding as B6. It should be set by G2 / G7.
  Results: `results/sharpness.json`.

## Needs Drew
1. **HS calls vs HS usage:** fastball 42% vs 90% at 3-1, 61% vs 87% at 2-0, and far off in most counts. The reason is
   above. Options:
   - accept;
   - extend the 3-0 evidence rule to 3-1 / 2-0 at HS;
   - wait for G2 / G7.
2. **Regrade the rows built on rules you changed on Dec 2:** A3, A4, C6 (2-2 chase), F5 (fouled back), I4 (mashed).
3. **Not landing vs the 15-point evidence step:** with 6–8 pitches seen, the block is partial (B7 10%, C7 10%, E6 26%).
   Is that slow enough, or too slow?
4. **P1 at two strikes:** the measured landed-so-far effect makes a pitch slightly less attractive with two strikes as it
   lands. Allow it?
5. **Exact spots:** down-and-away is still the pick in 38 of 98 rows (mostly off-speed). Is that as rare as you want?
6. **Humility and sharpness** are still stated priors: humility is V1.3's base temperature, sharpness the usage fit's
   dull end. Both are for G3 / G7 to set.
7. **Two-level humility** (targets within a pitch at T / 3) is my engineering call, to stop near-duplicate areas
   flattening the pick. Say if you want it changed.

## Notes
- **G6 encoding:** in this shell, `golden/fast.py` reports why-line mismatches unless run with `PYTHONUTF8=1`: an em dash
  read as cp1252. The numbers match to 3e-16. With UTF-8 mode it passes with 0 mismatches. This is a pre-existing
  environment issue, not V1.4.
- **Machine:** pools ran on 22 spawn workers (cores − 2) with the 48 GB guard and BLAS = 1. Timing ran serially. GPU not
  used (small matrices; engine code must not need one).

**Rerun:**
```
set PITCHIQ_DATA=C:\dev\pitchiq-data-final
set PYTHONUTF8=1
python v14/gates.py --label v14core1 --engine v14
python v14/core/check.py solver | sharpness | usage | bench | rows
```
