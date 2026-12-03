# V1.4 mid-course audit: five fresh reviewers (Dec 2, ~23:30)

Drew asked for a fresh audit after realizing Claude had been treating "match real pitch usage" as a yardstick. There
were five independent reviewers with no prior context: pitching coach, game theory, statistician, software engineer,
adversarial. Each read the plan, the reports, the code and the next job (core4), read-only.

**All five: DRIFTING.** The architecture is sound; the process slipped.

## What's genuinely better than V1.3 (all agree)
- The solver converges exactly (30k games, 0 failures).
- No code changes a call after the solve.
- Pitcher-controlled fits; 2026 is guarded.
- Calibration is much improved.
- MLB is directionally better than V1.3.
- The reports are honest about failures.

## Where it drifted (consensus)
1. **Usage leaked in as the yardstick.**
   - Hitter sharpness was set by matching real usage.
   - The HS humility tie-break picked "the mix spread most like real pitchers".
   - The humility revert was partly justified by "more off-speed than real".
   - Every report framed progress as the gap to usage.
2. **Limits sized to pass tests, which is V1.3's pattern moved upstream.**
   - The evidence limiter is "kept because P7 fails without it".
   - The tap cap and Group 2 caps are enforced by solve-measure-bisect loops on the output (`enforce_taps`,
     `enforce_group2`, `evidence_scale`), the same idea as V1.3's `cap_reads`.
   - The landed-strike rule (`hc_fix`) hand-patches one channel.
3. **The shown call is deterministic.** `pick = order[0]` is always the argmax. G7 scores the mix, not what the coach
   sees.
4. **The game layer is a game in name only.**
   - The hitter is about 10× duller than the pitcher, so his response is near uniform.
   - The mix comes from the hand-set humility, not from exploitability.
   - The equilibrium concept should be a committed mix (minimax / Stackelberg) against a reacting hitter, robust over the
     hitter's plausible range, with exploitability reported.
   - The dull hitter is why the evidence steps are unstable.
5. **Statistics.**
   - The within-pitcher fix is necessary but not enough. Usage-dependence is unmodelled: an effect measured at 4% usage
     doesn't hold at 45%, and within-day selection remains.
   - Part A uses ≤ 2025, so it touches the held-out year.
6. **Evaluation integrity.**
   - Goalposts moved after results: G5 200 → 700 ms, P7 redefined, a propensity floor, the MLB_kind G3 form.
   - 2025 has been opened twice.
   - G7 is structurally weak: no pitcher identity, a one-step replay, the hitter at real usage, the direct and correction
     parts opposite.
   - The gain shrank from +0.09 on 2024 to −0.05 on 2025, which points to overfitting.
   - Sims are not blind.
7. **Engineering.**
   - V1.4 runs V1.3's outcome code through a text-patched `exec`.
   - Six environment toggles can change the call.
   - There is no fit hash in the output.
   - G6 checks V1.3 parity, not V1.4.
   - G1 is anchored to rows V1.3 was tuned to.
   - The JS twin isn't started, and the iPad speed is unproven.
8. **Coach.**
   - Two-strike off-speed calls are success calls.
   - HS hitter's counts are 45–59% fastballs everywhere, with the count barely changing the mix (humility spreading it).
     At 2-0 the fastball beats the curve by 2.1 runs/100 for the same pitcher.
   - Walk %, K % and runs per at-bat are never reported.

## Is core4 right?
About half. The same-pitcher pitch effects and the honest miss model are real foundation fixes. But:
- it grades by "favours Part A's winner", which is wrong for a game: at equilibrium, the pitches in the mix have equal
  value;
- it never touches the game layer, the limiter loops or the deterministic pick.

## Corrective plan (synthesized; for Drew's decision)
1. **Hold core4. Freeze the yardsticks now.**
   - Every gate, metric and standard is committed before the next results; no edits after results come in.
   - Usage is removed from the main tables (context only).
   - Part A is recomputed on ≤ 2024 for development.
2. **Model usage-dependence directly, within pitcher:** outcome × how predictable that pitch was (from the behaviour
   model and his count history). This identifies how hitters react from data, and replaces the unidentified sharpness,
   the `hc_fix` patch and the usage-picked settings.
3. **Same-pitcher pitch effects (plus batter / situation) and the honest miss model,** from core4, run as separate
   ablations.
4. **The real game:**
   - solve the committed mix against a reacting hitter, robust over the hitter's plausible range;
   - report exploitability;
   - humility set small, from held-out model error;
   - the mix is tight where edges are big and loose only on true near-ties.
5. **Replace the limiter loops with priors fixed before the solve:**
   - a stronger today-prior (K_LAND);
   - effect-size priors for reads and Group 2;
   - delete `enforce_taps`, `enforce_group2` and `evidence_scale`;
   - report P2 / P3 / P7 honestly, even if they fail at first.
6. **Sample the shown pick from the mix** (seed logged), and evaluate what's shown.
7. **Judge at the at-bat level:** walk %, K % and runs per PA, by breaking-ball command.
8. **Engineering:**
   - freeze the outcome model into hashed, exported tables;
   - remove the `exec` of V1.3, and the environment toggles;
   - put a fit hash in the output;
   - a V1.4 parity gate;
   - the JS core, timed on a real iPad.
9. **Evaluation:**
   - rebuild G7: pitcher identity, the pitcher's own arsenal, whole at-bats or labelled one-step, controls, power;
   - **blind proof:** a randomized shadow trial (a coin per at-bat decides whether the call is followed) plus Drew's
     blind set. Whether to unseal 2026 once is Drew's rule to make.

Full reviewer reports: this session, Dec 2.
