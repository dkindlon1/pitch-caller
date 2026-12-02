# V1.4 solver speed spike: notes

## Step 1 (Dec 2): where V1.3's worst case goes
Measured with `node v14/spike/profile_v13.js` (8 pitches, D3). The numbers are wall ms on the cloud box.

| State | PA table solve | Root call |
|---|---|---|
| Worst: 4 pitches in the confidence band, every pitch near the not-landing line, a read on | 717 ms | 539 ms |
| Same arsenal, no band, no landing record | 435 ms | 4 ms |

**What this says:**
- **The call's cost is almost all the band and fade blending.** V1.3 re-solves the whole mix once per combination of
  pitches in the band (2^k). V1.4's single constrained solve removes that by design.
- **The PA table is the structural cost:** 435 ms even in the easy case. The profile's top entries are opEval / opPrep
  (outcome probabilities), ipvCached, sitShift, tabValue and costFromP. Together they evaluate outcome probabilities over
  every pitch × target × count × hitter sit option.
- **For V1.4, either:**
  1. compute each outcome probability once per (pitch, target, count) and reuse it across sit options and hitter
     beliefs, in flat arrays; or
  2. solve the PA table when the previous at-bat ends (the walk-up is 20+ s) on the worker, so the first pitch only
     pays for the call.

  The gate (≤ 200 ms for solve + call) stays as written. Option 2 is the fallback if option 1 isn't enough.
- **Next:** prototype the adaptive-hitter solve on one count state with flat precomputed outcome arrays, and time it in
  Python and node.

## Step 2 (Dec 2, desktop): prototype and speed test
Done: `v14/spike/REPORT.md`. Worst cold at-bat (fill + table + first call) 52 ms in node vs the 200 ms gate; first call
alone 3.3 ms; proto.py and proto.js agree to 3e-15.
