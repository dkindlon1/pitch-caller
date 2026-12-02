# V1.4 solver spike: report (Dec 2, desktop)

**Verdict: this design is fast enough.** The worst case is **52 ms** in node for one cold at-bat: outcome fill, table
solve and first call together, on the 8-pitch worst case. The gate is 200 ms. V1.3 on the same machine takes 672 ms
(`node v14/pace.js`).

**Fallback:** build the table during the walk-up. Then only the first call counts, and its worst case is **3.3 ms**.

## What was built
Code: `v14/spike/proto.py` (reference) and `v14/spike/proto.js` (iPad twin). `check.py` and `run.js` run them.

- **Calls:** each pitch × 10 targets.
  - Broad: zone, up half, down half, glove half, arm half.
  - The 4 corners.
  - V1.3's one chase: above the zone for a fastball, below it for off-speed. V1.3 has no outcome model for the other
    chase (fastball low, off-speed high), so those aren't offered.
- **Broad targets:** each is a mix of V1.3's grid targets inside its area. The weights come from a normal curve using
  the fitted miss spread (**inferred**; HS and college borrow Single-A's).
  - Caveat: V1.3's grid targets already include their own miss (~13 in, wider than the fitted 8–12 in), so the miss
    is counted twice.
  - V1.4 should fit one landing model per level instead.
- **Outcomes:** filled once per at-bat into flat float64 arrays `P[count][call][sit][outcome]`, using V1.3's own
  functions. No cell is ever recomputed.
  - JS: `opPrep` once per pitch × target × count, then `opEval` per sit.
  - engine.js doesn't export those two. The spike adds one export line when it loads the file into memory; the file
    on disk is untouched.
- **Hitter:** sits by a smooth (quantal) response.
  - **Sharpness is a stated prior,** run at 3 values: low, mid (= V1.3's 0.010), high.
  - His belief = level usage by count (worth 6 pitches) + what he's seen this at-bat, by class (FB / breaking / CH).
  - He weighs the pitcher's real class mix at 50% (also a stated prior).
- **Pitcher:** minimizes expected runs, with an entropy "humility" term at V1.3's temperature. The hard rules are
  limits inside the solve:
  - banned calls and chase at 3-0 / 3-1 / 2-2 get exactly 0;
  - the confidence band and not-landing reuse V1.3's weights;
  - Drew's 3-0 rule: the off-speed weight runs from 0 at 50% sure to full at 80% sure. "Sure" comes from today's
    strike counts (Beta posteriors).
  - A pitch under a limit keeps weight × its free share. This is V1.3's "blend with and without the pitch", done in
    one solve, with no 2^k.
- **At-bat:** backward induction over the 12 counts. Each count's game is a damped fixed point; the 2-strike foul
  loop is part of it.
- **Left out on purpose:** V1.3's look bins, coach and setup credits, the mashed and ground-ball rules, steal, pitch
  cap, and the floors, caps and tie-break.

## Timing (node, the gate)
Wall ms, one thread, 7 repeats per cell, worst-case states:
- odd pitches inside the confidence band;
- every pitch at 3 of 9 strikes today;
- late on the fastball.

The table shows the worst cell over the 3 sharpness values. "First" is the worst of 6 first-call states (0-0, 2-0,
3-1, 1-1, 3-2, 3-0). "Total" is the worst run.

| Pitches | Level | **a:** fill med | solve med | first worst | total worst (cold / warm) | **b:** fill med | solve med | first worst | total worst (cold / warm) |
|---|---|---|---|---|---|---|---|---|---|
| 4 | HS | 7.0 | 0.9 | 1.8 | 17 / 13 | 6.1 | 7.6 | 0.9 | 17 / 15 |
| 4 | D3 | 5.5 | 1.1 | 0.8 | 11 / 7 | 5.5 | 12.6 | 0.7 | 20 / 15 |
| 4 | D1 | 6.0 | 1.2 | 0.8 | 10 / 8 | 5.6 | 13.8 | 0.8 | 20 / 16 |
| 6 | HS | 11.0 | 1.3 | 1.7 | 30 / 13 | 10.8 | 11.8 | 1.5 | 26 / 24 |
| 6 | D3 | 9.6 | 1.8 | 1.4 | 13 / 12 | 9.7 | 29.7 | 1.1 | 42 / 31 |
| 6 | D1 | 9.7 | 1.8 | 1.1 | 13 / 12 | 9.8 | 18.2 | 1.2 | 32 / 24 |
| 8 | HS | 16.8 | 2.4 | 1.8 | 21 / 21 | 16.5 | 25.3 | 3.3 | 44 / 42 |
| 8 | D3 | 14.7 | 2.9 | 1.9 | 21 / 20 | 16.1 | 31.0 | 1.9 | 48 / 46 |
| 8 | D1 | 14.9 | 3.1 | 1.8 | 20 / 19 | 15.2 | 35.1 | 2.0 | 52 / 41 |

- **First at-bat after the app loads** (JIT cold, 8 pitches, D3, option b): 99 ms. Still under the gate.
- **Warm:** a second at-bat with the same arsenal and one more out. The fill has to be redone, because outs and bases
  change outcomes; it reuses the prep, the buffers and a warm-started solve. It saves 0–20%.
- **The fill is not the biggest cost in option b:** the 106-state solve is. In option a, the fill is ~75–80% of
  the time.
- **Python** (`results/bench_py.json`, 3 repeats): worst total 188 ms (a) / 343 ms (b); first call ≤ 15 ms.
- **Full rows:** `results/bench_node.json`. V1.3 reference: `results/pace_v13_this_machine.json`.

## Which belief option
- **(a)** One table at the prior belief; only the first call uses the real belief. 12 count games.
  - Worst 30 ms.
- **(b)** The table carries what the hitter has seen (counts per class). 106 count games.
  - Worst 52 ms.
- **How much the calls differ:** over all 162 first calls compared, the mix moves at most **2.7 points** (median
  0.35).

**Recommendation: (b).** It fits the budget with room to spare, and it values setups through what the hitter has seen
rather than ignoring it. (a) is the cheaper fallback, and the calls barely differ.

## Convergence
- **Tolerance:** max change in the mix (and the count value) per step < 1e-10. Damping starts at 0.5 and halves
  whenever the step grows (floor 0.02), up to 3,000 iterations.
- **Typical:** about 30 iterations per count game (median), 43–47 at most. The high-sharpness prior needs up to 1,925
  but converges.
- **Failures:**
  - **Timing grid:** 1 of 6,372 games. 6 pitches, D3, high sharpness, at 1-2 after seeing (FB 1, breaking 2): residual
    0.004.
  - **Property sweep** (~67k games): 2 distinct states. A D1 2-2 table state (residual 0.013) and one D3 1-2 root
    (residual 0.004), both at mid sharpness.
- **A smaller damping floor doesn't fix it,** so it is a slow orbit around an unstable point, not a damping problem.
  The leftover moves a call's share by at most ~1 point.
- **For V1.4:** a stronger fixed-point method (Anderson acceleration, or averaging the iterates). The time budget has
  room for it.

## Checks (`results/props.json`, `results/twin.json`)
- **Twin:** proto.py and proto.js agree to **3e-15** (limit 1e-9) on 6 cases: fill arrays, mix weights, every table
  value and 7 first calls each, including a banned-pitch case.
- **Banned calls:** exactly **0** in every table state and every first call (624 states swept, plus the twin cases).
- **No chase at 3-0 / 3-1 (or 2-2):** exactly **0** everywhere.
- **Smoothness:** props.py-style nudges on the prototype, against Drew's limits:

| Nudge | Steps | Worst move | Over 15 pts | Made a call 60%+ |
|---|---|---|---|---|
| One tap (late / early on FB, early on off-speed, crowding) | 180 | **12.6** | 0 | 0 |
| Confidence +0.02 near the cutoff | 126 | 19.5 | 5 | 0 |
| One more strike landed (off-speed, 9 thrown) | 180 | 60.3 | 14 | 0 |

- **One tap passes Drew's limits.**
- **Confidence:** the move is bounded by the band's slope (0.02 / 0.10 = 20% of the weight per step).
  - The first version put the weight inside the softmax, and moved up to 49 points.
  - The blend form fixed that.
- **One more strike:** all 14 over-15 steps are at **3-0 and 3-1, HS**.
  - **At 3-0 it is Drew's 50%→80% band.** At ~9 thrown, one strike moves "how sure" by ~15 points, which is half the
    band, so one pitch of evidence can move the off-speed share ~30–60 points.
    - It rises the right way (P6): at HS, off-speed at 3-0 goes 0 → 13% → 41% → 70% → 97% as the slider lands 4…8 of 9
      (3-pitch arsenal), with the fastball having no record.
    - **That crosses Drew's "below ~80% fastballs at 3-0 goes to Drew" line, so it goes to Drew.** Either widen the
      band, or accept that a clear day earns the curve.
  - **At 3-1 it is V1.3's not-landing fade band** (LAND_BLOCK_FROM → FULL), reused as is.
- **The 98 graded rows** (`results/rows.json`; not tuned, report only):
  - **Overall:** V1.3 passes 96/98 under the frozen rule; the prototype passes **77/98**.
    - Same top pitch: 85/98. Same top class: 86/98. Pitch-mix difference: median 7.6 points, worst 45.
    - Hard-rule rows: no Not-acceptable share at all.
  - **Why the 21 fail:**
    - **13 rows: acceptable share too low.** Mostly rows that ask for an exact spot (often down-away): broad targets
      spread the mix over the zone. That is the location ruling working, but those rows' spot labels predate it.
    - **4 setup floors and 2 ceilings:** setup credits are left out of the prototype.
    - **2 rows: small Not-acceptable shares** (F5 7.9%, I4 11.1%).

## The machine
- **CPU:** the property sweep (624 states) and the 98 rows ran in a spawn pool of 22 workers (cores − 2) with the
  48 GB guard and BLAS = 1 thread.
- **Timing runs were serial on one thread on purpose:** a full pool skews per-call ms, and this laptop CPU mixes
  P-cores and E-cores.
- **GPU (RTX 5070 Ti laptop) not used:**
  - torch here is CPU-only and cupy isn't installed;
  - the work is small matrices (≤ 80 × 24) and ~16k outcome cells, where the transfer cost exceeds the math;
  - engine code must not depend on a GPU anyway (the iPad has none).

## Files
- `proto.py` / `proto.js`: the prototype.
- `run.js`: the node bench and the twin's JS side.
- `check.py`: twin, Python bench, props, rows.
- `results/`: every number above.
- `s4_00.py` / `s4_00_result.json`: Job B, the 0-0 check. It is reported in
  `docs/REPORT_v14_desktop_data_2026-12-02.md` under "Post-hoc check".

**Rerun:**
```
set PITCHIQ_DATA=C:\dev\pitchiq-data-final
python v14/spike/check.py twin
node v14/spike/run.js bench --json v14/spike/results/bench_node.json
python v14/spike/check.py props
python v14/spike/check.py rows
python v14/spike/check.py bench
```
