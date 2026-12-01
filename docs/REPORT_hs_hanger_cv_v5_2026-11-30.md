# Plan v5 run: HS pitch kind × velocity and the hanger (2026-11-30)

Branch `feat/v13-hs-hanger-cv-v3` (worktree `C:/dev/pc-cv3`), from `audit/v13-final-audit` 5304070 plus the v1 CV code.
Data `PITCHIQ_DATA=C:/dev/pitchiq-data-final`; every output is under `$PITCHIQ_DATA/fits/hs_hanger_cv_v3/` (`env.txt` lists
the environment). No 2026 data was read, `--drew-go` stayed locked, Step 6 wasn't run, and nothing touched production.

## Bottom line
- **P (per-level policy table) ships alone as engine 1.3.3 / app 1.5.3** (commit 6152978). There are no call changes.
- **A (the HS table) stops for Drew at A4.** The refit wins easily on 2025 (−0.0122 nats per pitch, z ≈ 28), but three
  gates fail. Nothing was exported, and no shipped table changed.
- **B (the hanger) stops at B1.** No Single-A season qualifies. A coaching-rule hanger is **proposed** below, not shipped.

## P. Per-level policy (shipped)
- `data_tables/policy_v13.json` gives every policy constant per level (mlb, college, D1, D2, D3, hs, travel). Null means
  off, and each entry's unit is recorded.
- It's exported into `engine_data.json` as `POLICY`. Both engines read it from there: `engine.pol` and `engine.js pol`.
- `outcome_version` is the data fingerprint without `POLICY`. It equals the 1.3.2 data version (c756860d96), so pitchers
  learned on 1.3.2 don't relearn. `staleModel` keys on it.
- Checks:
  - the golden is byte-identical before and after on this machine;
  - `tests_policy_v13.py` 17/17 (changing one level's value moves only that level's calls, in Python and JS);
  - fast parity (default, hs, travel, D2) passes;
  - the keep-going suite has the same failing names as 5304070;
  - web: typecheck, 110/110 tests and build pass.
  - `opponent_exact_test` failed once under load (a self-comparison mismatch) and passed 12/12 twice when rerun alone.

## A0. Preflight (passed)
- **Inputs:** `freeze --check` OK. The mp caches match their recorded sha256. The hs5 cache was built once and is now
  read-only and frozen.
- **The v1 re-score reproduces:** (iii) − (i) = −0.012401, against v1's −0.01240.
- **Drift, explained (`a0/drift.md`):**
  - The shipped thru-2025 `pitch_velo` is a stale fit. It was written Nov 22 04:39 from the partial HS ingest, before
    the full-data ingest at 20:50, and was never refit.
  - The thru-2024 as-scored copy reproduces exactly from hs5. The "vs shipped" scores below use it, so they carry no drift.
- **Sample:**
  - 50.7% of typed pitches qualify (the floor is 40%).
  - Low tertile: 3,370 hitter's-count curves from 4,323 pitchers.
  - Split-half reliability of the usage share: **0.37**.

## A1. Selection test: **UNRESOLVED** (pre-registered: reliability 0.37 < 0.5)
The effect is what the table adds to the 3-1/2-0 gap (curve down-away minus fastball middle), in runs. B = 1000,
pitcher-clustered.

| estimand | effect | 95% CI |
|---|---|---|
| pooled (with form) | −0.0240 | [−0.0284, −0.0192] |
| pooled, no form term | −0.0274 | [−0.0317, −0.0229] |
| low / mid / high tertile | −0.0209 / −0.0157 / −0.0220 | low [−0.0288, −0.0128] |
| within-pitcher DiD | −0.0172 | [−0.0212, −0.0126] |
| games ≥ 95% typed | −0.0248 | [−0.0294, −0.0198] |

- As a share of pooled, the ratio CIs are low tertile [0.53, 1.20] and DiD [0.52, 0.88]. Both lower bounds clear 0.5, so
  without the reliability rule this would read **NOT** (not selection).
- Proxies don't fire: they explain −41% of the tertile gap, and that gap's CI covers 0.
- Without a table, the 3-1 gap is +0.089.

## A2/A3. Variants and the choice
- UNRESOLVED → variant **(b)**: kind pooled over early / hitter's / two-strike, velocity per count, the form term at
  neutral.
- Leave one season out, each variant minus shipped (shared base: these rank only):

  | held out | (a) | (b) | (c) |
  |---|---|---|---|
  | 2022 | −0.00827 | −0.00826 | −0.00822 |
  | 2023 | −0.00912 | −0.00910 | −0.00912 |
  | 2024 | −0.00981 | −0.00979 | −0.00981 |

- **2025, scored once** on the thru-2024 base, with (b)'s own as-scored mp:
  - **−0.01222 nats per pitch vs shipped, SE 0.00044.** The SE is the largest of the game, home, two-team and pitcher
    bootstraps.
  - Hitter's counts: −0.01261 (SE 0.00086).
  - **A3.2 is met.**
- **3-1 gap with its CI:** shipped table +0.068 (engine, default HS pitcher). Variants as fit: (a) +0.037
  [0.031, 0.044], (b) +0.065 [0.062, 0.067], (c) +0.037 [0.031, 0.044].
- **A5 (report only), 2025, (b) vs data (shipped in brackets):**
  - 0-2 SL/FB whiff ratio: 1.44 vs 1.45 (1.72).
  - Two-strike SL whiff per swing: 0.416 vs 0.360 (0.514).
  - HBP per pitch: 0.93% vs 0.96% (1.28%).
  - Count × kind calibration error: 0.048 (0.170) overall, 0.063 (0.164) for low-usage pitchers.
- **What would ship:**
  - `proposed/count_v13core.json`: (b) refit on 2022–25.
  - `proposed/mp_v13.json`: C0, `solve hs --merge`. It's version v13 with "mlb statcast" in its inputs, and the non-HS
    blocks are identical. In the c0tree it passes 12/13; the one fail is the not-yet-done export.

## A4. Gates: **STOP**
| gate | shipped | candidate | result |
|---|---|---|---|
| read-through v12 | 96/98 (D6, P7) | 96/98 (D6, P7) | pass |
| tests.py / tests_audit_v13 | 42/45 / 13 | 42/45 (same names) / 13 | pass |
| HS game mix: curve share of two-strike calls (21 games) | 46.9% | 29.8% | pass |
| H13 hard checks (no chase at 3-0/3-1, hard foul, no scouting) | as candidate | identical | pass |
| tie-fade sweep, max step per 0.0005 | 0.57 | 0.56 | pass |
| **HS floor-binding cells (f738240: 132)** | 132 | **160** | **fail** |
| **raw 3-1 fastball drop ≤ 20 points** | — | **−23.2 (curve not landing), −21.6 (low feel)** | **fail** |
| curve rise ≤ 10 points; 3-1 curve ≤ 35% | — | the curve only falls | pass |

**Why the gates fail:** the refit makes the HS changeup much better (0-2 whiff multiplier 1.59) and the curve a little
worse.
- Raw 3-1 on a normal day goes from FB 60 / CB 23 / CH 17 to FB 41 / CB 22 / CH 37.
- The fastball floor still holds the played 3-1 fastball at 72%, which is why more floor cells bind.
- D3 calls are unchanged.

**Drew-graded rows that move ≥ 5 points at HS and travel** (acceptable share, shipped → candidate). Every row moves the
same at travel.
- **D4: 0.824 → 0.644 (passes → fails)**;
- J7: 0.597 → 0.823 (fails → passes);
- B9: 0.856 → 0.764; C2: 0.971 → 0.887; C4: 1.00 → 0.836; C8: 1.00 → 0.818;
- D6: 0.789 → 0.728; E6: 0.920 → 0.707; F2: 1.00 → 0.946; F5: 0.795 → 0.712;
- F6: 0.521 → 0.633; G1: 1.00 → 0.939; H2: 0.812 → 0.866.

No hard-rule row has a not-acceptable share.

**The not-landing block row (HS 3-1):**
- Fastball 5/10: shipped FB 72 / CB 16 / CH 12; candidate FB 71 / CH 20 / CB 9.
- Fastball 4/10 (blocked): shipped CB 58 / CH 42; candidate CH 63 / CB 37.

The full mix table, the raw shares and the type shares after each read are in `a4/gates.md`.

## B. Hanger: stops at B1
- **Single-A:** Statcast covers about 33% of the Single-A schedule (2021–25: 526–579 of 1,777–1,956 games). It's only
  the Florida State League parks.
  - Counting only those venues, coverage is 100% (2021, 2023), 99.8% (2022) and **89.9% (2024, 2025)**.
  - Neither reading meets the 90% rule for 2023–25.
- **Triple-A qualifies:** 98–99% of games, 99% location.
- Per the plan, no fit was run.
- **Proposed instead (Drew's standing ruling: a coaching-rule hanger if the data can't identify one):**
  - **The rule:** off-speed aimed at the middle costs `HANGER_COACH` × run scale × min(1, (wt − 0.05) / (0.30 − 0.05))
    when wild_today > 0.05.
  - **The dead zone is a design choice.** With the data gate's own shape (from wt > 0), no size passes: HG-1a's slider
    "landing normally" (wt +0.014) always loses middle share.
  - **D3: 0.01 runs** (the smallest that passes HG-1a, 1b, 2, 3 with room, plus the v12 gated and control rows).
  - **HS:** it has 1 HG row, so per P5 it uses D3 × 1.669 = 0.0167. HG-4 alone passes at any size, 0 included, so
    HS's own size would be 0–0.005. That's more than one step apart, so both are shown.
  - The not-landing slider-middle scenario (HG-1b, 1-1) goes 10.0% → 0 at 0.01.
  - Files: `b/hanger_coach_size_w005.json`, `readthrough/hanger_coach_size_v5.py`.
  - Nothing is in the engine yet. `HANGER_COACH` is null at every level.

## Waiting on Drew
1. **A4:** whether the floor-binding rise (132 → 160), the raw 3-1 fastball drop (−23 / −22 points) and D4 failing at
   HS/travel are acceptable. The data case is strong; the changeup lean is the cost.
2. **A1:** the reliability rule made the verdict UNRESOLVED, though the ratios read NOT. Does that change the variant?
   (a) and (b) score the same on 2025.
3. **B1:** the Single-A coverage reading, and the proposed coaching-rule hanger (size, the 0.05 dead zone, the HS size).
4. Still open from before: the not-landing block, D6, the why line (unchanged; it can't name V1.3 drivers), FB + SI as
   "the fastball", went_back ignoring the count, and the read cap taking a college hitter's-count top pitch under 50%.

## Dec 1: what shipped (Drew's rulings)
- **Engine 1.3.4 / app 1.5.4** (commit 9609d12). Engine data 81f162f8fc, outcome_version 7bcc987ebc.
  - The outcome version changes, so each pitcher relearns once from his current values.
- **A shipped at HS and travel: variant (b),** with its HS mp scalars (C0). Drew accepted the three A4 failures.
  - **D4 regraded at HS and travel:** a changeup in the zone is acceptable there too. It's recorded as
    `acceptable_by_level` and `scenarios_v12.json` is re-frozen (sha 766b5b2a…); `scenarios.py` grades by level.
  - **The gates on the shipped files** (`a4_post/gates.md`) give the same numbers as before.
    - Read-through v12 at D3 is still 96/98 (D6, P7). D4 passes at HS and travel.
    - The only stops are the three accepted failures.
  - **Checks:**
    - golden_v13core re-made, and JS reproduces it;
    - fast parity: 0 mismatches at default, hs, travel and D2;
    - the keep-going suite has no new failing names (tests_v13_core 21 → 22 passing, still known-red);
    - web: typecheck, 110/110 tests and build pass.
  - **C4:**
    - tests_v13_core is re-pinned;
    - `final_test.py`'s frozen list now covers every file `engine.py` loads;
    - it refuses every mode while `results/v13step6/RAN.json` exists.
- **B: nothing ships.**
  - Single-A was counted on the Florida State League venues (Drew's ruling), and it's still **NOT IDENTIFIABLE**: the
    B5 power rule, from the design alone, gives MDE 0.537 > 0.5 logit (SE 0.192; 52,077 balls in play, 2023–24).
  - The fit was run report-only; the decision was already fixed:

    | | difference term (OS − FB, heart × reg) | held-out gain (nats per ball in play) |
    |---|---|---|
    | Single-A, fit 2023–24, score 2025 | −0.048 (SE 0.196; CI −0.43 to 0.34) | −0.00003 (SE 0.00004) |
    | Single-A LOSO 2023 / 2024 / 2025 | −0.072 / −0.066 / −0.048 | −0.000004 / −0.000056 / −0.000027 |
    | Triple-A (the level check) | −0.147 (SE 0.087) | +0.000003 (SE 0.00002) |

  - The Triple-A − Single-A difference is −0.099 (SE 0.214). Its MDE is 0.59, so the level trend can't be verified.
  - Robustness (hard taken from `events` where exit velocity is missing, and the in-zone regressor) gives the same
    picture.
  - There's no sign of a hanger beyond the fastball effect. If anything, an off-speed pitch over the heart on a wild day
    is hit less hard.
  - The coaching-rule hanger (0.01 runs at D3, 0.05 dead zone) stays **proposed** for Drew. `HANGER_COACH` is null.

**HS before and after (1.3.3 tables → 1.3.4):**

| | K% | BB% | HBP% | runs per game | 0-2 SL/FB whiff ratio |
|---|---|---|---|---|---|
| real HS | 21.0 | 14.1 | 4.1 | — | 1.45 (2025 data) |
| before | 33.9 | 14.5 | 3.8 | 5.56 | 1.72 |
| after | 32.0 | 14.1 | 3.2 | 5.65 (Δ +0.085, SE 0.22) | 1.44 |

- The K / BB / HBP and runs columns come from 400 seed-paired simulated games (`sim_pool`, seeds 1001+); SEs are about
  0.4 points on K and BB, 0.15 on HBP.
- The 0-2 ratio is model-implied on 2025's real pitches, as scored.
- The sim's K overshoot is the known HS sim gap, not new; the refit narrows it by 1.8 points.
