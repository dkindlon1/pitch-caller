# V1.4 scoreboard: the V1.3 starting point (Dec 2)

One command, `python3 v14/gates.py`, runs every ship gate on whatever engine is in the working tree. V1.3 (engine
f799d0a, JS 1.3.5) was run through it in full and recorded as the floor in `v14/baseline.json`. The floor is never edited
to make a candidate pass. Full results: `v14/results/*_v13_baseline.json`.

| Gate | What it checks | V1.3 |
|---|---|---|
| G1 rules | hard checks + Drew's 98 graded rows | **FAIL**: "hit hard once" moves another call 18.7 pts (limit 5); rows 96/98 (D6, P7) |
| P properties | 760 swept game states | **FAIL**: see below |
| G2 edge | paired sims vs staff, adaptive hitter | pending (desktop) |
| G3 calibration | held-out 2025 per level | pending (desktop) |
| G4 logic × stats | 198 fixed calls, two labellers | pending (labels); the sheet regenerates identically |
| G5 pace | worst first call in node ≤ 200 ms | **FAIL**: 1,253 ms (8 pitches, D3) |
| G6 engineering | Python = JS at 4 levels, export, web copies, golden | PASS |

## Property results (thresholds proposed by Claude, not yet ruled by Drew)

- **Hard rules across all 302 states at 3-0 / 3-1 / 2-2: no chase anywhere. A shaken-off call never came back (45 checks).** Pass.
- **Well-formed:** every mix sums to 1, only arsenal pitches, same answer twice. Pass.
- **Landing order:** more strikes landed never makes a pitch less likely. One dip of 2.6 pts (limit 2): the HS two-pitch
  curveball at 0-0, 7 → 8 of 9. Near-pass.
- **Cliffs (one small nudge moves the call more than 20 pts):** 23 found. 16 sit at the same place: the 7th strike of 9
  on a pitch, where `landing_hot` switches from off to on (moves up to 50 pts at 1-2). The rest: the score going one run
  different late (up to 32 pts at 3-1). This is the same kind of switch as the 3-1 cliff fixed in 1.3.5, in a different rule.
- **Single read:** 121 of 270 single reads move the call mix more than 30 pts (worst 76). Most are crowding (45), late on
  the fastball (30) and early on off-speed (27). None makes one call 80%+ on its own. Whether 30 pts is the right limit
  is Drew's call; the size of these moves is what the adaptive hitter in V1.4 should settle.

## What this says for V1.4

The engine is reliable on its hard rules and its two codebases agree. Its weak points are switches (rules that turn on at
a threshold), reads that swing the mix hard, and speed. Those are the parts the constrained solve replaces. Each V1.4 step
is run against this scoreboard before anything is called better.
