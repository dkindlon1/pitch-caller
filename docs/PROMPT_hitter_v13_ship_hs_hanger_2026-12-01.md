# Prompt: ship the HS refit and fit the hanger (Drew's Dec 1 rulings)

Run in Claude Code on the desktop, in the existing worktree `C:/dev/pc-cv3` (branch `feat/v13-hs-hanger-cv-v3`, now equal
to `origin/audit/v13-final-audit` at 4512a7d). Paste everything below the line.

---

Continue plan v5 (`docs/PLAN_hs_hanger_cv_v5_2026-11-28.md`) from your report
`docs/REPORT_hs_hanger_cv_v5_2026-11-30.md`. `PITCHIQ_DATA=C:\dev\pitchiq-data-final`; outputs stay under
`$PITCHIQ_DATA/fits/hs_hanger_cv_v3/`. Same standing constraints as before:
- no production, no main, no tags, no force-push;
- commit as Claude, with this session's attribution lines;
- 2026 is spent: no 2026 data, no `--drew-go`, no Step 6;
- the sha guard is checked after every job;
- run everything and capture its output before calling it done;
- Drew grades rows; anything you grade is marked proposed.

`audit/v13-final-audit` was fast-forwarded to 4512a7d (P, engine 1.3.3 / app 1.5.3) from the cloud session.

## Drew's rulings (Dec 1)
1. **A: ship the refit, variant (b), at HS and travel.** The three A4 gate failures (floor-binding 132 → 160, raw 3-1
   fastball −23 / −22, D4 at HS) are accepted. Keep (b) as the pre-registered UNRESOLVED choice.
   - **D4 is regraded at HS and travel:** a changeup in the zone is also acceptable there (2-1, bases loaded, 0 outs).
     Record it as a per-level acceptable list on the row: `acceptable_by_level: {"hs": [...the row's list..., "CH:zone"],
     "travel": same}`, with a status note "regraded (Drew, Dec 1): CH in zone OK at HS/travel after the HS refit".
     `readthrough/scenarios.py` (and the A4 per-level row runner) use it when grading at that level. D3 grading is
     unchanged. Re-freeze `scenarios_v12.json`'s sha and add a `changes` entry.
2. **B: count Single-A's 89.9% as enough.** Drew accepts the Florida State League venue coverage (100% 2021 and 2023,
   99.8% 2022, 89.9% 2024–25) as qualifying for the B1 rule.
   - Run B2–B6 exactly as written on those venues: fit 2023–24, score 2025, leave-one-season-out 2023–25 reported,
     Triple-A as the level check with the power rule.
   - Every other ship rule still applies (held-out gain > 2 SE, difference term > 2 SE, the level-trend rule, the A4 gates
     at every level).
   - If it ships: the data-fit H goes in `zone_v13.json` `class.hanger_gate` (per level: `class.hanger_gate_by_level`,
     plus the format check and a Python = JS golden row, arch's B8 note). It's outcome data, so it's part of
     `outcome_version`.
   - If any rule fails, stop at B7 and report. The coaching-rule hanger (0.01 at D3, 0.05 dead zone) stays proposed for
     Drew; don't ship it.

## Then C, once, with whatever ships from A and B
C0 (already in `proposed/`; redo the mp solve if B changes outcome data that mp depends on), then:
- export and `--check`, copy to web/lib, trim, rebuild dist;
- golden re-made, JS PASS, fast parity at default / hs / travel / d2;
- C4: re-pin tests_v13_core, fix the readiness frozen list, make `final_test.py` refuse after Step 6;
- **C5: engine 1.3.4 / app 1.5.4** in the same commit as the new `engine_data.json`. Release note: outcome_version
  changes, each pitcher relearns once from his current values, HS curve and changeup calls changed, and the hanger if it
  shipped.
- every check in C7 plus the A4 gates on the shipped files. Read-through v12 at D3 stays 96/98 (D6, P7); at HS and
  travel, D4 passes under the regrade.

**Push the feature branch** and wait for CI. If the fast-forward of `audit/v13-final-audit` is blocked again, stop and
print the one push command.

**Add a short section** to `docs/REPORT_hs_hanger_cv_v5_2026-11-30.md`: what shipped, B's numbers and outcome, and the
before/after HS K% / BB% / HBP and the 0-2 SL/FB ratio.
