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
   - Check: run the same situation 1,000 times, and the pitches shown match the mix within ±3 points (Drew: 1,000).
   - Every test grades what the coach actually sees.
2. **The mix comes from the game, not a dial.** A hitter who learns the engine's tendencies is part of the model.
   - Report, for every count and level, how many runs a hitter who fully learned the mix could gain ("exploitability").
     Bar: **≤ 0.5 runs per 100 pitches [Drew sets]**.
   - Check (reported, not forced): when one pitch is clearly better, the mix leans hard to it; it spreads out only on real
     near-ties.
3. **No patches.**
   - Nothing changes the call after the calculation.
   - Nothing inside the calculation measures the call and then shrinks things until a test passes. The three loops that
     do this today (`enforce_taps`, `enforce_group2`, `evidence_scale`) are deleted, with no replacement caps.
4. **Every number has a written source.** Each one is fitted from named data, Drew's ruling, or a stated assumption
   with a reason. That list ships with the engine.
   - No hidden switches that can change a call.
   - The output carries a fingerprint of the exact fitted tables used.
5. **The only hard rules** (Drew, Dec 3):
   - no chase pitch at 3-0 or 3-1;
   - 2-0, 3-0 and 3-1 are strike counts, so the target is the zone.

   Everything else is soft: it comes from the data, today's results and the situation.
6. **Data.**
   - 2026 is never read.
   - 2025 has been seen twice, so it counts as development data, not proof.

## 3b. What the engine is made of (Drew's rulings, Dec 3, 00:06–00:12)
**Removed:**
- shake-off "out for the at-bat";
- the low-confidence cutoff fade;
- the not-landing block and its fixed 8-pitch comeback;
- the pitch-limit push;
- the tap cap;
- the evidence step;
- the Group 2 caps (1.5× / 2×) and Claude's fixed starting sizes;
- the half-size cut on borrowed effects;
- the "main fastball" as best pitch or baseline;
- judging pitches against the fastball;
- the "strike only counts if the pitcher lands it" rule;
- the humility dial;
- hitter sharpness and the hitter's prior, both set from real usage;
- the fixed location-spread ratio;
- the caution margin (k·SE);
- "no sinker after a changeup";
- "mashed";
- the no-sudden-jumps check;
- the 98-row floor.

**How each pitch is valued:**
- **No pitch is the default.** Each pitch is compared with all of the pitcher's other pitches.
- **Starting evidence** comes from the pitch profile the coach or pitcher enters: type, shape, velocity, a strike grade
  (/10) and a confidence grade (/10). The level average fills in only what's missing.
- **It's updated by:**
  - how often he throws it;
  - how successful it is when he does;
  - which situations it works in.
- **Today:** strikes and good outcomes raise a pitch, and poor ones lower it.
  - It's smooth, and it can turn back around.
  - It's always weighed against what the count and situation need.
- **Any strike counts,** including a called strike on a take.
- **Shake-off (per pitch):**
  - the pitch he shook off isn't the very next call, but it can be called again on a later pitch;
  - repeated shake-offs of the same pitch lower its confidence, as a small signal that fades.

**The hitter and the mix:**
- The hitter learns. How much a pitch loses when it's predictable is measured from real data, within the same pitcher.
- That replaces humility, sharpness and the usage prior.
- The location mix comes from the same game plus the honest miss model for every target.

**Sequencing and logic ideas:**
- **Ideas the pro sequence data can test** (crossover, setups, climb the ladder, edge-then-expand, plus pitch vs the
  opposite side) get tested. Each gets the size the data shows, or nothing.
- **Ideas the data can't test are kept on Drew's approval,** as recognized sequencing and patterning: out front on
  off-speed, crowds the plate → fastball in, swing path (a scouting tag).
  - Each needs a small size.
  - Claude lists the proposed size per idea for Drew's sign-off before anything is built.
- **Borrowed pro effects** are used at full size at HS, with wider uncertainty, not cut in half.

**Graded rows:** they're sorted into three groups:
- still fits the rulings;
- broken by these rulings;
- unsure.

Only the unsure ones go back to Drew.

**Checked number (Drew's 3-0 point), HS, 2022–25, same table as Part A:**
- **Fastball at 3-0:** 92.4% of pitches. 43.8% are balls, 44.1% are called strikes, and 53.4% end in a good result for
  the pitcher.
- **Same-pitcher curveball at 3-0:** 60.3% good, about 2 runs per 100 pitches better than his fastball (SE 0.9).
- **Caveat:** that's on 3.6% of pitches. Part of the value is surprise, which the hitter-learning piece has to price.
  This table includes 2025, so it must be rebuilt on ≤ 2024 for development decisions.

## 4. The tests (frozen)
| # | Test | What it shows | Pass bar |
|---|---|---|---|
| T1 | Hard checks | Rules never broken | 100% |
| T2 | Your 98 graded rows | Agreement with you; **test only, never tuned to** | Reported; no floor anchored to V1.3 |
| T3 | Real-game replay (≤ 2024, season held out) | V1.4 vs actual pitchers and vs V1.3. Uses each pitcher's own arsenal; labelled "one pitch, then real play" | Better than V1.3 at every level; **development only, not proof** |
| T4 | At-bat sims against a hitter who adapts | Walk %, K %, runs per PA, by level and by how well the pitcher commands his breaking ball | Beats V1.3 and "typical pitcher" at every level. **The engine's own world, so not proof** |
| T5 | Honesty of predictions | Predicted strike / ball / contact rates match reality on a held-out season | 90% intervals cover 85–95% |
| T6 | Coach sense checks: P1 landing order, P4 hard rules, P5 well-formed, P6 ranked list (P2 tap, P3 sudden jumps and P7 evidence step removed, Drew Dec 3) | Calls make sense to a coach | Reported honestly; failures explained; **never forced** |
| T7 | Speed | Worst case on a **real iPad** | ≤ 2 seconds (Drew, Dec 3) |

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
- How much hitters learn is not yet measured. The plan is to measure it from how a pitch's results get worse the more
  predictable it is (within the same pitcher). If the data can't pin it, that is reported, and a stated range is used,
  not a tuned dial.

## Change log
- Dec 3, 00:12: Drew's point-by-point rulings on the rule list (section 3b, hard rules, T6, T7). Recorded before any results.
