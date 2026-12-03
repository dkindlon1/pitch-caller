# V1.4 job 5: fastball share by count, real vs V1.4 (all levels)

Fastball share of V1.4's call mix (four-pitch arsenal, check.py usage) vs real pitchers. **stage 2** = before job 5; **Part B** = the strike fix at every count, stated priors; **final** = Part B + the settings picked on the 2024 replay (HS humility 0.0025; other levels unchanged). Flag = final more than 15 points from real. **What works** (Part A, same-pitcher): the kind with the fewest runs; an off-speed kind is named only if it beats the fastball by more than 2 SE, FB if none beats it and at least half the off-speed kinds are worse by more than 2 SE, else 'about even'; the gaps are runs/100 pitches vs the fastball (negative = better than the fastball). College has no pitch-by-pitch outcome data: Single-A is shown as the nearest level.

## mlb  (what works from MLB)

| count | stage 2 | Part B | final | real | gap | flag | what works | off-speed vs FB, runs/100 ± SE |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 0.51 | 0.51 | 0.51 | 0.61 | -10 |  | about even | CB +0.0±0.1, SL -0.1±0.1, CH +0.1±0.1 |
| 1-0 | 0.57 | 0.57 | 0.57 | 0.60 | -3 |  | about even | CB +0.2±0.1, SL -0.1±0.1, CH +0.2±0.1 |
| 0-1 | 0.49 | 0.49 | 0.49 | 0.51 | -2 |  | about even | CB +0.1±0.1, SL +0.1±0.1, CH +0.2±0.1 |
| 1-1 | 0.52 | 0.52 | 0.52 | 0.52 | +0 |  | FB | CB +0.3±0.1, SL +0.0±0.1, CH +0.3±0.1 |
| 2-0 ⚑H | 0.71 | 0.71 | 0.71 | 0.72 | -1 |  | FB | CB +0.7±0.3, SL +0.3±0.2, CH +0.5±0.2 |
| 2-1 ⚑H | 0.62 | 0.61 | 0.61 | 0.60 | +2 |  | about even | CB +0.1±0.2, SL -0.1±0.2, CH +0.4±0.2 |
| 1-2 ⚑2K | 0.33 | 0.33 | 0.33 | 0.46 | -12 |  | SL | CB -0.2±0.1, SL -0.5±0.1, CH -0.4±0.1 |
| 0-2 ⚑2K | 0.32 | 0.33 | 0.33 | 0.45 | -12 |  | CH | CB +0.0±0.2, SL -0.2±0.1, CH -0.6±0.1 |
| 3-0 ⚑H | 0.82 | 0.83 | 0.83 | 0.95 | -12 |  | FB | SL +0.1±0.6, CH +2.6±0.8 |
| 3-1 ⚑H | 0.79 | 0.79 | 0.79 | 0.78 | +1 |  | FB | CB +1.2±0.6, SL +1.1±0.4, CH +1.5±0.4 |
| 2-2 ⚑2K | 0.35 | 0.35 | 0.35 | 0.50 | -15 |  | SL | CB -0.3±0.2, SL -0.6±0.1, CH -0.3±0.1 |
| 3-2 ⚑2K | 0.42 | 0.41 | 0.41 | 0.62 | -22 | FLAG | SL | CB -0.4±0.4, SL -1.8±0.2, CH -0.5±0.3 |

## hs  (what works from HS)

| count | stage 2 | Part B | final | real | gap | flag | what works | off-speed vs FB, runs/100 ± SE |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 0.48 | 0.48 | 0.46 | 0.76 | -30 | FLAG | FB | CB +0.8±0.1, SL +0.5±0.1, CH +0.9±0.2 |
| 1-0 | 0.56 | 0.56 | 0.73 | 0.85 | -11 |  | FB | CB +1.4±0.2, SL +0.8±0.2, CH +0.5±0.3 |
| 0-1 | 0.50 | 0.50 | 0.58 | 0.64 | -6 |  | about even | CB +0.2±0.1, SL -0.0±0.2, CH +0.9±0.2 |
| 1-1 | 0.54 | 0.54 | 0.65 | 0.70 | -6 |  | FB | CB +0.5±0.2, SL -0.1±0.2, CH +1.0±0.3 |
| 2-0 ⚑H | 0.53 | 0.53 | 0.64 | 0.87 | -24 | FLAG | FB | CB +2.1±0.4, SL +1.3±0.5, CH +1.3±0.7 |
| 2-1 ⚑H | 0.61 | 0.62 | 0.85 | 0.81 | +4 |  | FB | CB +1.0±0.3, SL +1.2±0.4, CH +0.3±0.5 |
| 1-2 ⚑2K | 0.35 | 0.35 | 0.31 | 0.57 | -27 | FLAG | SL | CB -1.3±0.2, SL -1.7±0.3, CH +0.1±0.4 |
| 0-2 ⚑2K | 0.36 | 0.37 | 0.29 | 0.61 | -32 | FLAG | SL | CB -1.3±0.3, SL -1.6±0.4, CH -0.6±0.4 |
| 3-0 ⚑H | 0.56 | 0.56 | 0.74 | 0.92 | -18 | FLAG | CB | CB -2.1±0.9, SL -1.4±1.1, CH +0.5±1.0 |
| 3-1 ⚑H | 0.50 | 0.50 | 0.50 | 0.90 | -40 | FLAG | about even | CB -0.6±0.7, SL -0.8±0.8, CH -0.1±1.0 |
| 2-2 ⚑2K | 0.29 | 0.28 | 0.16 | 0.64 | -48 | FLAG | SL | CB -0.9±0.3, SL -1.9±0.4, CH +0.3±0.4 |
| 3-2 ⚑2K | 0.18 | 0.21 | 0.09 | 0.81 | -73 | FLAG | SL | CB -2.5±0.5, SL -2.8±0.8, CH -2.0±0.9 |

## college_d1  (what works from A)

| count | stage 2 | Part B | final | real | gap | flag | what works | off-speed vs FB, runs/100 ± SE |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 0.59 | 0.59 | 0.59 | 0.61 | -2 |  | SL | CB +0.1±0.1, SL -0.2±0.1, CH +0.1±0.1 |
| 1-0 | 0.65 | 0.65 | 0.65 | 0.70 | -5 |  | about even | CB +0.7±0.2, SL +0.1±0.2, CH +0.4±0.2 |
| 0-1 | 0.55 | 0.55 | 0.55 | 0.47 | +8 |  | about even | CB +0.4±0.2, SL +0.1±0.2, CH +0.3±0.2 |
| 1-1 | 0.59 | 0.59 | 0.59 | 0.51 | +8 |  | about even | CB +0.4±0.2, SL +0.1±0.2, CH +0.5±0.2 |
| 2-0 ⚑H | 0.79 | 0.79 | 0.79 | 0.80 | -1 |  | about even | CB +0.8±0.5, SL +0.4±0.3, CH +0.2±0.5 |
| 2-1 ⚑H | 0.69 | 0.69 | 0.69 | 0.68 | +1 |  | about even | CB +1.6±0.4, SL -0.4±0.3, CH -0.1±0.4 |
| 1-2 ⚑2K | 0.38 | 0.38 | 0.38 | 0.43 | -5 |  | SL | CB -0.5±0.3, SL -1.4±0.2, CH -0.3±0.3 |
| 0-2 ⚑2K | 0.33 | 0.34 | 0.34 | 0.45 | -11 |  | CB | CB -1.0±0.3, SL -0.6±0.3, CH +0.3±0.3 |
| 3-0 ⚑H | 0.84 | 0.85 | 0.85 | 0.94 | -9 |  | about even | SL +0.2±0.9, CH +0.4±1.1 |
| 3-1 ⚑H | 0.82 | 0.82 | 0.82 | 0.85 | -3 |  | FB | CB +2.0±1.0, SL +0.6±0.6, CH +3.3±1.0 |
| 2-2 ⚑2K | 0.36 | 0.36 | 0.36 | 0.48 | -13 |  | SL | CB -0.6±0.4, SL -1.4±0.2, CH -0.3±0.3 |
| 3-2 ⚑2K | 0.39 | 0.37 | 0.37 | 0.67 | -31 | FLAG | SL | CB -0.5±0.8, SL -1.6±0.5, CH -0.4±0.6 |

## college_d2  (what works from A)

| count | stage 2 | Part B | final | real | gap | flag | what works | off-speed vs FB, runs/100 ± SE |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 0.59 | 0.59 | 0.59 | 0.61 | -2 |  | SL | CB +0.1±0.1, SL -0.2±0.1, CH +0.1±0.1 |
| 1-0 | 0.65 | 0.65 | 0.65 | 0.70 | -6 |  | about even | CB +0.7±0.2, SL +0.1±0.2, CH +0.4±0.2 |
| 0-1 | 0.54 | 0.54 | 0.54 | 0.47 | +7 |  | about even | CB +0.4±0.2, SL +0.1±0.2, CH +0.3±0.2 |
| 1-1 | 0.59 | 0.59 | 0.59 | 0.51 | +8 |  | about even | CB +0.4±0.2, SL +0.1±0.2, CH +0.5±0.2 |
| 2-0 ⚑H | 0.79 | 0.79 | 0.79 | 0.80 | -1 |  | about even | CB +0.8±0.5, SL +0.4±0.3, CH +0.2±0.5 |
| 2-1 ⚑H | 0.67 | 0.68 | 0.68 | 0.68 | -0 |  | about even | CB +1.6±0.4, SL -0.4±0.3, CH -0.1±0.4 |
| 1-2 ⚑2K | 0.37 | 0.37 | 0.37 | 0.43 | -6 |  | SL | CB -0.5±0.3, SL -1.4±0.2, CH -0.3±0.3 |
| 0-2 ⚑2K | 0.33 | 0.33 | 0.33 | 0.45 | -12 |  | CB | CB -1.0±0.3, SL -0.6±0.3, CH +0.3±0.3 |
| 3-0 ⚑H | 0.83 | 0.84 | 0.84 | 0.94 | -10 |  | about even | SL +0.2±0.9, CH +0.4±1.1 |
| 3-1 ⚑H | 0.81 | 0.82 | 0.82 | 0.85 | -3 |  | FB | CB +2.0±1.0, SL +0.6±0.6, CH +3.3±1.0 |
| 2-2 ⚑2K | 0.35 | 0.35 | 0.35 | 0.48 | -14 |  | SL | CB -0.6±0.4, SL -1.4±0.2, CH -0.3±0.3 |
| 3-2 ⚑2K | 0.38 | 0.36 | 0.36 | 0.67 | -31 | FLAG | SL | CB -0.5±0.8, SL -1.6±0.5, CH -0.4±0.6 |

## college_d3  (what works from A)

| count | stage 2 | Part B | final | real | gap | flag | what works | off-speed vs FB, runs/100 ± SE |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 0.61 | 0.61 | 0.61 | 0.61 | -0 |  | SL | CB +0.1±0.1, SL -0.2±0.1, CH +0.1±0.1 |
| 1-0 | 0.66 | 0.66 | 0.66 | 0.70 | -4 |  | about even | CB +0.7±0.2, SL +0.1±0.2, CH +0.4±0.2 |
| 0-1 | 0.54 | 0.54 | 0.54 | 0.47 | +7 |  | about even | CB +0.4±0.2, SL +0.1±0.2, CH +0.3±0.2 |
| 1-1 | 0.59 | 0.59 | 0.59 | 0.51 | +8 |  | about even | CB +0.4±0.2, SL +0.1±0.2, CH +0.5±0.2 |
| 2-0 ⚑H | 0.80 | 0.80 | 0.80 | 0.80 | -0 |  | about even | CB +0.8±0.5, SL +0.4±0.3, CH +0.2±0.5 |
| 2-1 ⚑H | 0.68 | 0.69 | 0.69 | 0.68 | +0 |  | about even | CB +1.6±0.4, SL -0.4±0.3, CH -0.1±0.4 |
| 1-2 ⚑2K | 0.36 | 0.37 | 0.37 | 0.43 | -6 |  | SL | CB -0.5±0.3, SL -1.4±0.2, CH -0.3±0.3 |
| 0-2 ⚑2K | 0.31 | 0.32 | 0.32 | 0.45 | -13 |  | CB | CB -1.0±0.3, SL -0.6±0.3, CH +0.3±0.3 |
| 3-0 ⚑H | 0.83 | 0.83 | 0.83 | 0.94 | -10 |  | about even | SL +0.2±0.9, CH +0.4±1.1 |
| 3-1 ⚑H | 0.82 | 0.82 | 0.82 | 0.85 | -3 |  | FB | CB +2.0±1.0, SL +0.6±0.6, CH +3.3±1.0 |
| 2-2 ⚑2K | 0.35 | 0.34 | 0.34 | 0.48 | -14 |  | SL | CB -0.6±0.4, SL -1.4±0.2, CH -0.3±0.3 |
| 3-2 ⚑2K | 0.37 | 0.36 | 0.36 | 0.67 | -32 | FLAG | SL | CB -0.5±0.8, SL -1.6±0.5, CH -0.4±0.6 |
