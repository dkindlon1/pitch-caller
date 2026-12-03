# V1.4 frozen standard: what success means and how it's tested

**Status:** DRAFT for Drew's review. Nothing runs until he approves it. Once approved, it's frozen at a commit hash. Only
Drew can change it, in writing, **before** results come in, with the date and the reason logged at the bottom.
Numbers marked **[Drew sets]** are my proposals; he decides them.

## 1. The goal (Drew, Dec 2)
Give the statistically and logically best pitch for a successful outcome **on the pitch, in the at-bat and in the
game**. We are not copying how often pitchers throw a pitch; we are chasing the highest success rate. Fix the
foundation, don't patch outputs. The engine is not deterministic.

## 2. What "success" means
- **The measure is runs allowed,** plus the things that cause them: walks, strikeouts, hard contact. It's judged at three
  levels:
  - **per pitch:** runs saved vs the same pitcher's other options;
  - **per at-bat:** walk %, K %, runs per plate appearance;
  - **per game:** runs per game in sims.
- **How often real pitchers throw a pitch is never a measure.** It can appear as a context column. It is never a target,
  a tie-breaker, a setting source or a counted error.

## 3. Non-negotiables (pass / fail, checked in the code, not just claimed)
1. **Not deterministic.**
   - The pitch shown to the coach is drawn from the engine's mix, and the draw is logged so it can be replayed.
   - Check: run the same situation 1,000 times, and the pitches shown match the mix within ±3 points.
   - Every test grades what the coach actually sees.
2. **The mix comes from the game, not a dial.** A hitter who learns the engine's tendencies is part of the model.
   - Report, for every count and level, how many runs a hitter who fully learned the mix could gain ("exploitability").
     Bar: **≤ 0.5 runs per 100 pitches [Drew sets]**.
   - Check (reported, not forced): when one pitch is clearly better, the mix leans hard to it; it spreads out only on real
     near-ties.
3. **No patches.**
   - Nothing changes the call after the calculation.
   - Nothing inside the calculation measures the call and then shrinks things until a test passes. The three loops that
     do this today (`enforce_taps`, `enforce_group2`, `evidence_scale`) are deleted.
   - **The tap cap is removed (Drew, Dec 2, 23:52).** There is no "one tap ≤ 15 pts / never 60%+" rule. A coach's
     in-game input counts for exactly as much as the evidence is worth, and nothing more.
   - Group 2 (≤ 1.5× each / 2× combined) becomes a **starting assumption about how much weight unproven ideas get**,
     set before the calculation and reported honestly afterward. It is never forced by a loop.
4. **Every number has a written source.** Each one is fitted from named data, your ruling, or a stated assumption with a
   reason. That list ships with the engine.
   - No hidden switches that can change a call.
   - The output carries a fingerprint of the exact fitted tables used.
5. **Hard rules stay hard** (your list in the proposal).
6. **Data.**
   - 2026 is never read.
   - 2025 has been seen twice, so it counts as development data, not proof.

## 4. The tests (frozen)
| # | Test | What it shows | Pass bar |
|---|---|---|---|
| T1 | Hard checks | Rules never broken | 100% |
| T2 | Your 98 graded rows | Agreement with you; **test only, never tuned to** | Reported; no floor anchored to V1.3 |
| T3 | Real-game replay (≤ 2024, season held out) | V1.4 vs actual pitchers and vs V1.3. Uses each pitcher's own arsenal; labelled "one pitch, then real play" | Better than V1.3 at every level; **development only, not proof** |
| T4 | At-bat sims against a hitter who adapts | Walk %, K %, runs per PA, by level and by how well the pitcher commands his breaking ball | Beats V1.3 and "typical pitcher" at every level. **The engine's own world, so not proof** |
| T5 | Honesty of predictions | Predicted strike / ball / contact rates match reality on a held-out season | 90% intervals cover 85–95% |
| T6 | Coach sense checks (P1, P3–P7; P2 tap check removed) | Landing order, cliffs, ranked list, evidence step | Reported honestly; failures explained; **never forced** |
| T7 | Speed | Worst case on a **real iPad** | ≤ 700 ms |

## 5. The proof (blind; the only tests that can say "better than real pitchers")
1. **Your blind set:** about 40 new situations. For each, you rank the calls from V1.4, V1.3 and a typical pitcher
   without knowing which is which.
   - Pass: **you prefer V1.4 in at least 60% of them [Drew sets]**.
   - Built after this spec is frozen; never used for tuning.
2. **Randomized shadow trial:** in real games, a coin flip per at-bat decides whether the engine's call is followed or
   the coach's own.
   - Compare walk %, K % and runs per PA.
   - The sample size is worked out and written down before it starts.
   - Pass: **the engine's at-bats allow fewer runs per PA, with the 90% interval below zero [Drew sets]**.

## 6. How we work from here
- **One change per job.** Each change is shown before and after on the frozen tests, so you can see what it did.
- **Every claim comes with a number, a range, the data it came from, and a label:** development or blind.
- **No "looks good", "on track" or "fixed"** without the output that shows it.
- **No new numeric rulings in reaction to a single result.** If a test fails, we fix the cause in the model, or we
  record the failure.
- **Reviews of the plan are done by someone who didn't write it.**

## 7. Known limits (stated so nobody over-claims)
- HS data has pitch type, velocity and order, but no location.
- College has balls and strikes only.
- Location effects come from pro data.
- How sharply a hitter guesses is not yet measured. The plan is to measure it from how a pitch's results get worse the
  more predictable it is (within the same pitcher). Until then it's a stated assumption with a range, not a tuned dial.

## Change log
- (empty: frozen on approval)
