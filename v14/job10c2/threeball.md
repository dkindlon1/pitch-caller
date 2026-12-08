# Job 10c part 2: calls at 3-0 and 3-1 that change with the base refit

Engine `app/engine_v14.js` (unchanged since `7fac5902`). Old bundle `bf8e56d92e10…`, new bundle `eb1b64ac1701…`.

## (a) Read-through rows at 3-0 or 3-1

- Row 4 (3-0, "3-0, fastball landing"): before Fastball strike, no spot; after Fastball strike, no spot: did not change (same call; changed: close_list).
- Row 5 (3-0, "3-0, breaking ball landing better today"): before Slider strike, no spot; after Slider strike, no spot: did not change.
- Row 6 (3-1, "3-1, fastball landing"): before Fastball strike, no spot; after Fastball strike, no spot: did not change.
- Row 7 (3-1, "3-1, breaking ball landing better today"): before Slider strike, no spot; after Slider strike, no spot: did not change.
- Row 19 (3-1, "3-1, tie game in the 7th"): before Curveball strike, no spot; after Curveball strike, no spot: did not change (same call; changed: close_list).
- Row 20 (3-1, "The same 3-1, up 8 in the 2nd"): before Curveball strike, no spot; after Curveball strike, no spot: did not change (same call; changed: reason_line, close_list).
- Row 31 (3-0, "Walk spot: tie, runner on third, bottom 7th"): before Changeup strike, no spot; after Changeup strike, no spot: did not change.
- Row 32 (3-0, "Walk spot: up 1, second and third, bottom 7th"): before Curveball strike, no spot; after Curveball strike, no spot: did not change (same call; changed: close_list).

## (b) Paired run: 2,000 situations at 3-0 and 2,000 at 3-1

The test file's own generator, seed 20261207, one stream: 27,992 situations drawn, 3,745 skipped (game over),
75 dropped (beyond 2,000 for their count). Each kept situation called with its own seed and no coach choices,
on both bundles. Hard rules (intent strike, no spot): 8,000 of 8,000 calls hold.

| Count | Calls | Pitch changed | Intent or spot changed | Same call, close list or group changed |
|---|---|---|---|---|
| 3-0 | 2000 | 176 | 0 | 258 |
| 3-1 | 2000 | 51 | 0 | 80 |

Changes grouped by old call -> new call (app kind of the pitch and intent):

| Count | Old -> new | Calls |
|---|---|---|
| 3-0 | CH strike -> FB strike | 31 |
| 3-0 | SL strike -> CB strike | 21 |
| 3-0 | CH strike -> CB strike | 20 |
| 3-0 | CH strike -> FC strike | 18 |
| 3-0 | CH strike -> SI strike | 16 |
| 3-0 | SL strike -> FB strike | 10 |
| 3-0 | SL strike -> SI strike | 10 |
| 3-0 | CH strike -> CH strike | 9 |
| 3-0 | SL strike -> FC strike | 9 |
| 3-0 | CH strike -> SL strike | 8 |
| 3-0 | FC strike -> CB strike | 4 |
| 3-0 | CB strike -> FB strike | 3 |
| 3-0 | CB strike -> FC strike | 2 |
| 3-0 | FB strike -> CB strike | 2 |
| 3-0 | FB strike -> SI strike | 2 |
| 3-0 | SI strike -> CB strike | 2 |
| 3-0 | SI strike -> FB strike | 2 |
| 3-0 | SL strike -> SL strike | 2 |
| 3-0 | CB strike -> SI strike | 1 |
| 3-0 | FB strike -> FC strike | 1 |
| 3-0 | FC strike -> FC strike | 1 |
| 3-0 | SI strike -> CH strike | 1 |
| 3-0 | SI strike -> SL strike | 1 |
| 3-1 | CB strike -> SI strike | 11 |
| 3-1 | CB strike -> FB strike | 7 |
| 3-1 | CB strike -> FC strike | 6 |
| 3-1 | SL strike -> SI strike | 4 |
| 3-1 | CB strike -> CH strike | 3 |
| 3-1 | CH strike -> FB strike | 3 |
| 3-1 | CH strike -> SI strike | 3 |
| 3-1 | SL strike -> CH strike | 3 |
| 3-1 | SL strike -> FC strike | 3 |
| 3-1 | CB strike -> SL strike | 2 |
| 3-1 | CH strike -> CH strike | 2 |
| 3-1 | CH strike -> SL strike | 2 |
| 3-1 | CH strike -> FC strike | 1 |
| 3-1 | SL strike -> SL strike | 1 |

## Every changed situation

| # | Count | Arsenal kinds | Old call | New call | Old close list (group) | New close list (group) |
|---|---|---|---|---|---|---|
| 6 | 3-1 | FC,SL,CH,FB,SI,FB | Splitter (SL) strike | Fastball (CH) strike | Splitter strike (all) | Splitter strike; Fastball strike (finishes) |
| 11 | 3-0 | SI,CH,SL,CB,CH,SI | Sinker (CH) strike | Two-seam (CB) strike | Two-seam strike; Sinker strike (missed) | Two-seam strike (all) |
| 20 | 3-1 | CB,FC,CH,CH,FB | Sweeper (CB) strike | Sinker (FC) strike | Sweeper strike (all) | Sweeper strike; Sinker strike; Slider strike (missed) |
| 46 | 3-0 | SI,SI,FC,SL,SL,CB | Fastball (SL) strike | Curveball (FC) strike | Fastball strike (all) | Curveball strike; Fastball strike (missed) |
| 49 | 3-0 | SI,SL,SI | Slider (SL) strike | Sinker (SI) strike | Slider strike (all) | Sinker strike; Slider strike (missed) |
| 53 | 3-0 | SL,CH,FC | Cutter (CH) strike | Sweeper (SL) strike | Sweeper strike; Cutter strike (missed) | Sweeper strike; Sinker strike (all) |
| 64 | 3-0 | SI,SL,FB,FC,FB | Fastball (SL) strike | Changeup (FB) strike | Sweeper strike; Fastball strike; Changeup strike; Splitter strike (all) | Sweeper strike; Fastball strike; Changeup strike; Splitter strike (all) |
| 77 | 3-1 | SL,SL,CB,SL | Changeup (SL) strike | Cutter (SL) strike | Changeup strike; Cutter strike (missed) | Changeup strike; Cutter strike (missed) |
| 93 | 3-0 | FC,CH,SL | Sweeper (CH) strike | Knuckle-curve (FC) strike | Knuckle-curve strike; Sweeper strike; Curveball strike (finishes) | Knuckle-curve strike; Curveball strike (missed) |
| 177 | 3-0 | SI,FB,CH | Knuckle-curve (CH) strike | Changeup (FB) strike | Changeup strike; Knuckle-curve strike (all) | Changeup strike (all) |
| 187 | 3-0 | FB,CH,SL,CH,FC | Sinker (SL) strike | Changeup (FC) strike | Slider strike; Fastball strike; Sinker strike; Sweeper strike; Changeup strike (all) | Slider strike; Sinker strike; Changeup strike (all) |
| 193 | 3-0 | FC,CB,SL,CB,CH,SL | Knuckle-curve (SL) strike | Splitter (CB) strike | Two-seam strike; Splitter strike; Knuckle-curve strike; Sweeper strike; Fastball strike; Changeup strike (missed) | Two-seam strike; Splitter strike; Knuckle-curve strike; Sweeper strike; Changeup strike (missed) |
| 202 | 3-0 | SL,FB,CH,SI | Knuckle-curve (CH) strike | Curveball (FB) strike | Knuckle-curve strike (all) | Curveball strike; Knuckle-curve strike (missed) |
| 220 | 3-1 | FC,CB,FC,CB,FC,CH | Two-seam (CB) strike | Knuckle-curve (FC) strike | Two-seam strike; Splitter strike (all) | Knuckle-curve strike; Two-seam strike; Splitter strike (all) |
| 228 | 3-1 | FB,CH,FC,SL,SI,FB | Changeup (SL) strike | Knuckle-curve (SI) strike | Splitter strike; Changeup strike; Knuckle-curve strike (all) | Splitter strike; Changeup strike; Knuckle-curve strike (all) |
| 245 | 3-0 | FC,FC,SI,CH | Slider (CH) strike | Curveball (FC) strike | Curveball strike; Slider strike (missed) | Curveball strike (all) |
| 264 | 3-0 | CH,CB,SI,CH,SL,FB | Sweeper (CH) strike | Curveball (SI) strike | Sweeper strike; Fastball strike (missed) | Curveball strike; Fastball strike (all) |
| 290 | 3-0 | SL,CH,CH,FB | Changeup (CH) strike | Fastball (CH) strike | Changeup strike; Fastball strike (all) | Sweeper strike; Changeup strike; Fastball strike (all) |
| 301 | 3-1 | FB,CH,FC,FC | Cutter (CH) strike | Two-seam (FB) strike | Two-seam strike; Cutter strike (all) | Two-seam strike; Cutter strike (all) |
| 372 | 3-0 | CH,SI,FB,SL,FB,CH | Cutter (CH) strike | Slider (FB) strike | Cutter strike (missed) | Knuckle-curve strike; Slider strike; Cutter strike (missed) |
| 380 | 3-0 | SL,CB,SL,CH,SL | Sweeper (CH) strike | Changeup (SL) strike | Sweeper strike (all) | Changeup strike; Sinker strike; Sweeper strike (all) |
| 419 | 3-0 | FB,CH,FC,CH | Slider (CH) strike | Fastball (FB) strike | Fastball strike; Slider strike; Changeup strike (all) | Fastball strike; Slider strike; Changeup strike (all) |
| 437 | 3-0 | CH,SI,FB,SI,FC,FB | Fastball (SI) strike | Changeup (FB) strike | Splitter strike; Fastball strike; Changeup strike; Cutter strike; Two-seam strike; Sinker strike (all) | Fastball strike; Changeup strike; Cutter strike; Two-seam strike; Sinker strike (all) |
| 454 | 3-1 | CB,FB,CH | Cutter (CB) strike | Knuckle-curve (CH) strike | Cutter strike; Slider strike (all) | Cutter strike; Slider strike; Knuckle-curve strike (missed) |
| 460 | 3-0 | SL,FC | Two-seam (SL) strike | Changeup (FC) strike | Two-seam strike; Changeup strike (missed) | Changeup strike (all) |
| 470 | 3-0 | SI,SI,SL,FC | Splitter (SL) strike | Sinker (SI) strike | Curveball strike; Sinker strike; Splitter strike (all) | Curveball strike; Sinker strike (all) |
| 490 | 3-0 | FB,CH,FB,CH,FB | Fastball (CH) strike | Knuckle-curve (FB) strike | Curveball strike; Knuckle-curve strike; Fastball strike (all) | Curveball strike; Knuckle-curve strike; Fastball strike; Splitter strike (all) |
| 518 | 3-0 | FB,CH,FC | Sweeper (CH) strike | Curveball (FC) strike | Sweeper strike (all) | Sweeper strike; Curveball strike (missed) |
| 551 | 3-1 | CH,SL,CB,CH | Sweeper (CH) strike | Two-seam (CH) strike | Two-seam strike; Sweeper strike (all) | Two-seam strike; Sweeper strike (all) |
| 554 | 3-0 | FC,CH,SL,FB | Knuckle-curve (CH) strike | Sweeper (FC) strike | Sweeper strike; Knuckle-curve strike (all) | Sweeper strike (all) |
| 560 | 3-1 | SI,CH,CB,CH,SL | Cutter (CB) strike | Two-seam (SI) strike | Two-seam strike; Cutter strike (all) | Two-seam strike; Cutter strike (all) |
| 562 | 3-0 | SI,CB,FC,CB,FB,CH | Two-seam (CH) strike | Splitter (CB) strike | Two-seam strike (all) | Splitter strike; Two-seam strike (missed) |
| 573 | 3-0 | CH,FB,FC,CH | Knuckle-curve (CH) strike | Changeup (FC) strike | Changeup strike; Knuckle-curve strike (all) | Changeup strike; Knuckle-curve strike (all) |
| 639 | 3-0 | CH,FC,CH | Fastball (CH) strike | Sweeper (CH) strike | Fastball strike (all) | Sweeper strike; Fastball strike (all) |
| 649 | 3-0 | FB,SL,CB,CB,CH,SL | Splitter (CH) strike | Sinker (CB) strike | Curveball strike; Sinker strike; Splitter strike (missed) | Curveball strike; Sinker strike (all) |
| 659 | 3-0 | SI,FB,SL,CH | Sweeper (CH) strike | Curveball (FB) strike | Slider strike; Sweeper strike (all) | Changeup strike; Curveball strike; Slider strike; Sweeper strike (missed) |
| 684 | 3-0 | FB,SL,FC,FB,CH,FB | Slider (CH) strike | Splitter (FC) strike | Fastball strike; Sinker strike; Splitter strike; Slider strike; Knuckle-curve strike (missed) | Fastball strike; Sinker strike; Splitter strike; Knuckle-curve strike (all) |
| 688 | 3-0 | FC,SI,SL,FC,SL,SL | Knuckle-curve (SL) strike | Changeup (SL) strike | Sweeper strike; Knuckle-curve strike; Cutter strike; Changeup strike (missed) | Sweeper strike; Knuckle-curve strike; Cutter strike; Changeup strike (missed) |
| 695 | 3-0 | FC,CB,CB,SI,SI,SL | Cutter (FC) strike | Sweeper (CB) strike | Cutter strike; Sweeper strike (missed) | Sweeper strike (missed) |
| 701 | 3-0 | FC,SL,CB,FC | Curveball (SL) strike | Knuckle-curve (CB) strike | Curveball strike (missed) | Curveball strike; Knuckle-curve strike (missed) |
| 706 | 3-0 | CB,FB,CH,FB,CH,CB | Sweeper (CH) strike | Changeup (CH) strike | Splitter strike; Two-seam strike; Sweeper strike; Sinker strike; Changeup strike; Curveball strike (finishes) | Splitter strike; Two-seam strike; Sinker strike; Changeup strike; Curveball strike (finishes) |
| 708 | 3-0 | CH,FB,FB,FB | Cutter (CH) strike | Changeup (FB) strike | Cutter strike (all) | Cutter strike; Changeup strike (missed) |
| 713 | 3-0 | CB,CB,SL,FC,CH | Knuckle-curve (SL) strike | Two-seam (CB) strike | Two-seam strike; Knuckle-curve strike (missed) | Two-seam strike (all) |
| 759 | 3-0 | SL,FB,FB,CH,CH | Knuckle-curve (CH) strike | Curveball (SL) strike | Curveball strike; Cutter strike; Knuckle-curve strike; Two-seam strike (missed) | Curveball strike; Cutter strike (all) |
| 773 | 3-0 | FB,FC,CH,SL,SI,CB | Sweeper (SL) strike | Changeup (SI) strike | Sweeper strike (all) | Sweeper strike; Changeup strike (missed) |
| 796 | 3-0 | FB,CH,FC,FC | Fastball (CH) strike | Sinker (FC) strike | Splitter strike; Fastball strike; Sinker strike; Curveball strike (all) | Splitter strike; Fastball strike; Sinker strike; Curveball strike (all) |
| 799 | 3-1 | FC,CH,FB,FB,CH,FB | Changeup (CH) strike | Curveball (FB) strike | Slider strike; Sweeper strike; Changeup strike; Curveball strike (all) | Slider strike; Sweeper strike; Changeup strike; Curveball strike (all) |
| 825 | 3-0 | FC,FB,CH,CH,FB | Curveball (CH) strike | Knuckle-curve (FB) strike | Slider strike; Knuckle-curve strike; Curveball strike (finishes) | Slider strike; Knuckle-curve strike (missed) |
| 880 | 3-1 | CB,SL,SI,SI,CH,CH | Knuckle-curve (CH) strike | Splitter (CH) strike | Splitter strike; Knuckle-curve strike (all) | Splitter strike (all) |
| 925 | 3-1 | SL,SI,CH,SL | Sinker (CH) strike | Changeup (SI) strike | Changeup strike; Sinker strike (missed) | Changeup strike (all) |
| 931 | 3-0 | CB,SL,CH,SI | Sweeper (SL) strike | Cutter (SI) strike | Sweeper strike; Cutter strike (all) | Cutter strike (all) |
| 956 | 3-0 | CB,CH | Two-seam (CH) strike | Changeup (CB) strike | Changeup strike; Two-seam strike (missed) | Changeup strike (all) |
| 961 | 3-0 | FB,CB | Splitter (CB) strike | Slider (FB) strike | Slider strike; Splitter strike (all) | Slider strike; Splitter strike (all) |
| 970 | 3-0 | SL,CB,SL,SI | Curveball (SL) strike | Two-seam (CB) strike | Two-seam strike; Curveball strike; Fastball strike (all) | Two-seam strike; Curveball strike; Fastball strike (all) |
| 978 | 3-0 | SL,CB | Changeup (SL) strike | Fastball (CB) strike | Changeup strike; Fastball strike (all) | Changeup strike; Fastball strike (all) |
| 991 | 3-0 | CH,CB,CH | Fastball (CH) strike | Curveball (CB) strike | Splitter strike; Curveball strike; Fastball strike (all) | Curveball strike (all) |
| 1002 | 3-0 | CH,CB,CH,CB | Sweeper (CH) strike | Splitter (CB) strike | Sweeper strike (all) | Sweeper strike; Splitter strike (missed) |
| 1027 | 3-0 | CH,FB,FC,SI,CH,CH | Cutter (CH) strike | Changeup (SI) strike | Knuckle-curve strike; Fastball strike; Two-seam strike; Changeup strike; Sweeper strike; Cutter strike (finishes) | Fastball strike; Two-seam strike; Changeup strike (all) |
| 1033 | 3-1 | SL,SI,CH | Cutter (SL) strike | Sweeper (CH) strike | Cutter strike; Sweeper strike (all) | Cutter strike; Sweeper strike (all) |
| 1046 | 3-0 | CH,SI,CB | Slider (CH) strike | Cutter (CB) strike | Slider strike; Cutter strike (all) | Slider strike; Cutter strike (all) |
| 1047 | 3-0 | CH,SI | Sinker (CH) strike | Slider (SI) strike | Sinker strike; Slider strike (missed) | Slider strike (all) |
| 1105 | 3-0 | FC,FB,SL | Changeup (SL) strike | Two-seam (FC) strike | Two-seam strike; Changeup strike (missed) | Two-seam strike (all) |
| 1119 | 3-0 | CB,CB,FB | Sweeper (CB) strike | Sinker (FB) strike | Knuckle-curve strike; Sweeper strike; Sinker strike (missed) | Sinker strike (all) |
| 1131 | 3-0 | FC,CH,CH,CB | Splitter (CH) strike | Knuckle-curve (CB) strike | Splitter strike; Knuckle-curve strike (all) | Knuckle-curve strike (all) |
| 1190 | 3-1 | CH,SL,FB,FB,SI,CH | Splitter (CH) strike | Changeup (FB) strike | Splitter strike (all) | Splitter strike; Changeup strike (missed) |
| 1195 | 3-1 | FB,SL,CB,SL,FC,SL | Splitter (CB) strike | Two-seam (FC) strike | Splitter strike (all) | Splitter strike; Two-seam strike (missed) |
| 1253 | 3-0 | CH,FC,SL,CB,FC,FC | Fastball (CH) strike | Changeup (FC) strike | Fastball strike; Splitter strike; Knuckle-curve strike; Two-seam strike; Changeup strike (missed) | Splitter strike; Two-seam strike; Changeup strike (all) |
| 1277 | 3-0 | SL,SI | Sweeper (SL) strike | Knuckle-curve (SI) strike | Sweeper strike; Knuckle-curve strike (all) | Sweeper strike; Knuckle-curve strike (all) |
| 1307 | 3-1 | CH,FC,FB,FC,SL,CH | Sweeper (CH) strike | Splitter (SL) strike | Splitter strike; Sweeper strike (all) | Splitter strike; Sweeper strike (all) |
| 1321 | 3-0 | FC,FB,CB,SL,CH,CH | Changeup (CH) strike | Sweeper (FC) strike | Sweeper strike; Fastball strike; Cutter strike; Changeup strike (missed) | Sweeper strike; Fastball strike; Cutter strike (all) |
| 1329 | 3-0 | CH,SI,SI,SI,SL | Cutter (SL) strike | Slider (SI) strike | Cutter strike (all) | Slider strike; Cutter strike (all) |
| 1393 | 3-0 | SI,FC,CH,SL | Two-seam (CH) strike | Curveball (SI) strike | Two-seam strike (all) | Curveball strike; Slider strike; Two-seam strike (missed) |
| 1455 | 3-0 | SI,FB,CB,SI,CB | Knuckle-curve (FB) strike | Two-seam (SI) strike | Two-seam strike; Knuckle-curve strike; Cutter strike (all) | Two-seam strike; Knuckle-curve strike (all) |
| 1456 | 3-0 | SL,FB,FC,FB,CH,CH | Knuckle-curve (CH) strike | Cutter (CH) strike | Curveball strike; Sweeper strike; Splitter strike; Knuckle-curve strike; Cutter strike (finishes) | Curveball strike; Sweeper strike; Splitter strike; Cutter strike (finishes) |
| 1459 | 3-0 | CH,FB,SL,CH,CB,FC | Changeup (SL) strike | Slider (CB) strike | Changeup strike; Slider strike (all) | Changeup strike; Slider strike (all) |
| 1530 | 3-1 | SI,SL,SI,SL,CB,CB | Sinker (CB) strike | Cutter (SI) strike | Cutter strike; Sinker strike; Changeup strike (missed) | Cutter strike; Sinker strike (missed) |
| 1535 | 3-1 | SI,CB,CH,FC,CH,FC | Changeup (CB) strike | Slider (CH) strike | Changeup strike; Slider strike (all) | Changeup strike; Slider strike (all) |
| 1573 | 3-0 | CH,FB,SL | Cutter (CH) strike | Knuckle-curve (FB) strike | Cutter strike (all) | Knuckle-curve strike (all) |
| 1594 | 3-0 | SL,SL,FB | Curveball (SL) strike | Changeup (FB) strike | Curveball strike; Changeup strike (all) | Changeup strike (all) |
| 1615 | 3-1 | SI,CB | Two-seam (CB) strike | Slider (SI) strike | Slider strike; Two-seam strike (all) | Slider strike; Two-seam strike (all) |
| 1652 | 3-0 | SL,CH | Cutter (CH) strike | Splitter (SL) strike | Splitter strike; Cutter strike (missed) | Splitter strike (all) |
| 1668 | 3-0 | SI,SI,FC,CH | Two-seam (CH) strike | Fastball (FC) strike | Two-seam strike (all) | Knuckle-curve strike; Fastball strike; Two-seam strike (all) |
| 1678 | 3-0 | CH,CB | Cutter (CH) strike | Curveball (CB) strike | Cutter strike (all) | Cutter strike; Curveball strike (all) |
| 1703 | 3-0 | CH,CH,SL,SI,FB | Two-seam (CH) strike | Cutter (SI) strike | Two-seam strike; Sinker strike; Splitter strike; Cutter strike; Sweeper strike (finishes) | Splitter strike; Cutter strike; Sweeper strike (missed) |
| 1738 | 3-0 | CB,CB,FB,FC,SL | Sinker (FB) strike | Curveball (CB) strike | Curveball strike; Sinker strike; Slider strike; Two-seam strike (all) | Curveball strike; Sinker strike; Slider strike; Two-seam strike (all) |
| 1757 | 3-1 | SI,CB,FB,FC,FC | Cutter (CB) strike | Two-seam (FC) strike | Cutter strike; Two-seam strike (missed) | Two-seam strike (all) |
| 1758 | 3-0 | CB,SL,SI,FB | Fastball (SL) strike | Changeup (CB) strike | Changeup strike; Fastball strike (all) | Changeup strike; Fastball strike (all) |
| 1763 | 3-1 | SL,SL,CB | Splitter (CB) strike | Cutter (SL) strike | Splitter strike (all) | Cutter strike; Splitter strike (missed) |
| 1764 | 3-0 | FB,CB,FC,CB,FC,SI | Changeup (CB) strike | Knuckle-curve (FC) strike | Cutter strike; Changeup strike; Knuckle-curve strike; Sinker strike; Splitter strike (all) | Cutter strike; Changeup strike; Knuckle-curve strike; Sinker strike; Splitter strike (all) |
| 1782 | 3-0 | CH,FB,SI,CH,CH,CB | Slider (CH) strike | Changeup (FB) strike | Fastball strike; Changeup strike; Sweeper strike; Slider strike; Cutter strike (missed) | Changeup strike; Sweeper strike; Cutter strike (all) |
| 1784 | 3-0 | FB,FB,FC,SL | Changeup (SL) strike | Slider (FB) strike | Splitter strike; Slider strike; Changeup strike (all) | Splitter strike; Slider strike; Changeup strike (all) |
| 1796 | 3-0 | SI,CB,FC,CH,CH,SL | Sinker (CH) strike | Curveball (FC) strike | Curveball strike; Sinker strike (finishes) | Curveball strike (missed) |
| 1805 | 3-1 | FC,FB,CH,FC | Knuckle-curve (CH) strike | Slider (FC) strike | Slider strike; Knuckle-curve strike (all) | Slider strike; Knuckle-curve strike (all) |
| 1809 | 3-0 | FB,SL | Splitter (SL) strike | Sweeper (FB) strike | Splitter strike (all) | Sweeper strike; Splitter strike (missed) |
| 1835 | 3-0 | SI,FC,SI,SL,FB | Sinker (SL) strike | Changeup (FC) strike | Two-seam strike; Changeup strike; Sinker strike (all) | Two-seam strike; Changeup strike; Sinker strike (all) |
| 1842 | 3-0 | CB,SL,CH | Changeup (CH) strike | Splitter (CB) strike | Changeup strike (all) | Splitter strike; Changeup strike (all) |
| 1855 | 3-1 | FC,FB,CB | Changeup (CB) strike | Sweeper (FB) strike | Sweeper strike; Changeup strike (missed) | Sinker strike; Sweeper strike; Changeup strike (missed) |
| 1861 | 3-0 | SL,FB,CB,SI,SI | Curveball (SL) strike | Knuckle-curve (SI) strike | Curveball strike (all) | Curveball strike; Fastball strike; Knuckle-curve strike (all) |
| 1885 | 3-0 | CB,FB,FC,CH | Knuckle-curve (FB) strike | Curveball (CB) strike | Curveball strike; Knuckle-curve strike; Fastball strike (all) | Curveball strike; Knuckle-curve strike (all) |
| 1902 | 3-0 | SL,CB,SL,FB,CH | Curveball (SL) strike | Slider (CB) strike | Curveball strike; Slider strike; Knuckle-curve strike (missed) | Slider strike (all) |
| 1933 | 3-0 | FC,SI,CH | Curveball (CH) strike | Sinker (FC) strike | Sinker strike; Curveball strike (finishes) | Sinker strike (all) |
| 1941 | 3-0 | SL,FB,FB | Curveball (SL) strike | Splitter (FB) strike | Curveball strike; Splitter strike; Changeup strike (all) | Curveball strike; Splitter strike; Changeup strike (all) |
| 1948 | 3-1 | CH,FB,SI,CB,FC,CB | Sweeper (CB) strike | Curveball (FB) strike | Curveball strike; Sweeper strike; Knuckle-curve strike (missed) | Curveball strike; Sweeper strike; Knuckle-curve strike (missed) |
| 1950 | 3-0 | CH,SI,SL,CB | Slider (CH) strike | Cutter (SI) strike | Slider strike; Cutter strike; Fastball strike; Two-seam strike (missed) | Cutter strike; Fastball strike; Two-seam strike (all) |
| 1959 | 3-0 | SL,SI,FB,FB | Slider (SL) strike | Splitter (FB) strike | Slider strike; Splitter strike; Sweeper strike (all) | Splitter strike; Sweeper strike (all) |
| 1977 | 3-1 | SI,FC,CB,SL | Sweeper (CB) strike | Changeup (FC) strike | Sweeper strike; Two-seam strike (all) | Changeup strike; Sweeper strike; Two-seam strike (missed) |
| 2035 | 3-0 | SI,SL,CH,SL,SI,SL | Changeup (SL) strike | Fastball (SI) strike | Changeup strike; Fastball strike; Sweeper strike (all) | Changeup strike; Fastball strike; Sweeper strike (all) |
| 2059 | 3-0 | FC,SL,FC,CB,SL | Two-seam (FC) strike | Sweeper (CB) strike | Sinker strike; Two-seam strike; Sweeper strike (missed) | Sinker strike; Two-seam strike; Sweeper strike (missed) |
| 2092 | 3-0 | CH,FB,FC,FB | Curveball (CH) strike | Sweeper (FC) strike | Curveball strike; Slider strike; Sweeper strike (missed) | Slider strike; Sweeper strike (all) |
| 2115 | 3-0 | CH,FB,CH | Sinker (CH) strike | Knuckle-curve (FB) strike | Two-seam strike; Sinker strike (all) | Two-seam strike; Knuckle-curve strike; Sinker strike (missed) |
| 2160 | 3-0 | FB,FB,CB,CH,CH,CB | Knuckle-curve (CH) strike | Fastball (CH) strike | Sweeper strike; Two-seam strike; Splitter strike; Fastball strike; Knuckle-curve strike; Curveball strike (missed) | Sweeper strike; Two-seam strike; Splitter strike; Fastball strike; Knuckle-curve strike; Curveball strike (missed) |
| 2163 | 3-0 | FC,FB,FC,CH,SI,CH | Changeup (CH) strike | Curveball (FB) strike | Curveball strike; Changeup strike (all) | Curveball strike (all) |
| 2188 | 3-0 | FB,CH | Sinker (CH) strike | Fastball (FB) strike | Fastball strike; Sinker strike (missed) | Fastball strike (all) |
| 2198 | 3-0 | CH,SL,CH,SL,CH | Cutter (SL) strike | Changeup (SL) strike | Knuckle-curve strike; Cutter strike; Changeup strike (all) | Knuckle-curve strike; Cutter strike; Changeup strike (all) |
| 2203 | 3-1 | SI,FC,SL,CB | Sinker (CB) strike | Splitter (SI) strike | Splitter strike; Sinker strike (all) | Splitter strike; Sinker strike (all) |
| 2206 | 3-0 | CB,SI,CH,FC,FC,CB | Curveball (CH) strike | Knuckle-curve (CB) strike | Cutter strike; Curveball strike; Slider strike; Knuckle-curve strike (missed) | Cutter strike; Curveball strike; Slider strike; Knuckle-curve strike (missed) |
| 2210 | 3-0 | CH,CH,FB,CB,FC,FC | Knuckle-curve (CH) strike | Changeup (FB) strike | Sweeper strike; Knuckle-curve strike; Changeup strike; Slider strike; Splitter strike (all) | Changeup strike; Slider strike; Splitter strike (all) |
| 2232 | 3-0 | FB,SL,FB,FC,FC | Two-seam (SL) strike | Slider (FC) strike | Two-seam strike; Slider strike (all) | Two-seam strike; Slider strike (all) |
| 2257 | 3-0 | CB,SI,CH,FB | Slider (CH) strike | Knuckle-curve (CB) strike | Knuckle-curve strike; Slider strike (missed) | Knuckle-curve strike (all) |
| 2267 | 3-0 | FB,SL,CH | Changeup (SL) strike | Two-seam (FB) strike | Changeup strike (all) | Two-seam strike; Changeup strike (missed) |
| 2268 | 3-0 | SL,SI,FB,CH,SI | Splitter (CH) strike | Two-seam (SI) strike | Sweeper strike; Slider strike; Curveball strike; Splitter strike; Two-seam strike (missed) | Sweeper strike; Slider strike; Curveball strike; Two-seam strike (all) |
| 2269 | 3-0 | CB,CH,FB,CB,FC,FB | Two-seam (CH) strike | Slider (CB) strike | Slider strike; Two-seam strike; Fastball strike; Splitter strike (all) | Slider strike; Fastball strike (all) |
| 2271 | 3-1 | FC,FB,SL,FB,FB | Fastball (SL) strike | Slider (FC) strike | Slider strike; Fastball strike; Two-seam strike (all) | Slider strike; Fastball strike; Two-seam strike (all) |
| 2277 | 3-0 | FC,CH,CH,FB,FC | Sweeper (FB) strike | Knuckle-curve (FC) strike | Fastball strike; Slider strike; Sweeper strike; Knuckle-curve strike (all) | Fastball strike; Slider strike; Sweeper strike; Knuckle-curve strike (all) |
| 2297 | 3-1 | SI,CB,SI,FB | Sinker (CB) strike | Two-seam (SI) strike | Cutter strike; Sinker strike; Two-seam strike; Fastball strike (missed) | Cutter strike; Two-seam strike; Fastball strike (all) |
| 2415 | 3-0 | CH,FC,SI,FB,CB,FB | Sweeper (CH) strike | Curveball (SI) strike | Sweeper strike; Two-seam strike; Curveball strike; Cutter strike (finishes) | Two-seam strike; Curveball strike; Cutter strike (missed) |
| 2425 | 3-0 | CB,SI,SL,SL,SL,SI | Changeup (SL) strike | Fastball (CB) strike | Changeup strike; Splitter strike (all) | Fastball strike; Changeup strike; Splitter strike (missed) |
| 2435 | 3-0 | CB,SI,SI,SL,FB | Sweeper (SI) strike | Curveball (SL) strike | Two-seam strike; Changeup strike; Sweeper strike; Curveball strike; Knuckle-curve strike (all) | Two-seam strike; Changeup strike; Sweeper strike; Curveball strike; Knuckle-curve strike (all) |
| 2438 | 3-1 | FC,SL,SL,CB,FB | Fastball (CB) strike | Curveball (FB) strike | Fastball strike; Curveball strike (all) | Fastball strike; Curveball strike (all) |
| 2453 | 3-0 | SL,CB | Knuckle-curve (SL) strike | Changeup (CB) strike | Knuckle-curve strike; Changeup strike (all) | Knuckle-curve strike; Changeup strike (all) |
| 2458 | 3-1 | CB,SI,CB,FC | Two-seam (CB) strike | Slider (SI) strike | Slider strike; Two-seam strike; Splitter strike (all) | Slider strike; Splitter strike (all) |
| 2462 | 3-0 | CB,SL,SL,CB,FB,CH | Changeup (SL) strike | Sweeper (CB) strike | Changeup strike; Sweeper strike (all) | Sweeper strike (all) |
| 2492 | 3-0 | CB,CH,CH | Knuckle-curve (CH) strike | Sweeper (CB) strike | Knuckle-curve strike (all) | Sweeper strike; Knuckle-curve strike (all) |
| 2500 | 3-0 | FC,SL,FC,CH,SI,CH | Slider (SI) strike | Changeup (CH) strike | Sweeper strike; Splitter strike; Curveball strike; Changeup strike; Slider strike; Knuckle-curve strike (all) | Sweeper strike; Splitter strike; Curveball strike; Changeup strike; Slider strike; Knuckle-curve strike (all) |
| 2514 | 3-0 | CH,FB | Sweeper (CH) strike | Curveball (FB) strike | Sweeper strike (all) | Sweeper strike; Curveball strike (all) |
| 2517 | 3-1 | CB,SL,SL,FC | Fastball (CB) strike | Sinker (SL) strike | Fastball strike; Sinker strike (all) | Fastball strike; Sinker strike (all) |
| 2598 | 3-0 | CH,FC,SL,FC,CB | Curveball (CH) strike | Knuckle-curve (SL) strike | Curveball strike; Knuckle-curve strike; Sinker strike (all) | Knuckle-curve strike; Sinker strike (all) |
| 2603 | 3-0 | FB,CH,CH,SL,FC,CH | Knuckle-curve (CH) strike | Cutter (FB) strike | Cutter strike; Knuckle-curve strike (missed) | Cutter strike; Knuckle-curve strike (missed) |
| 2650 | 3-0 | CH,FB | Sinker (CH) strike | Curveball (FB) strike | Sinker strike; Curveball strike (missed) | Curveball strike (all) |
| 2657 | 3-0 | FC,SI,CH,SL,SL,SL | Fastball (SL) strike | Cutter (SI) strike | Fastball strike (all) | Cutter strike; Fastball strike (all) |
| 2663 | 3-1 | CB,CB,SL,FB,SL,SI | Two-seam (CB) strike | Sinker (FB) strike | Two-seam strike; Sinker strike (all) | Sinker strike (all) |
| 2667 | 3-1 | CB,FB | Cutter (CB) strike | Two-seam (FB) strike | Cutter strike (all) | Cutter strike; Two-seam strike (missed) |
| 2670 | 3-1 | CB,SI | Knuckle-curve (CB) strike | Two-seam (SI) strike | Knuckle-curve strike (all) | Knuckle-curve strike; Two-seam strike (missed) |
| 2676 | 3-0 | FB,FB,CH,FB | Changeup (CH) strike | Slider (FB) strike | Slider strike; Changeup strike (all) | Slider strike (all) |
| 2719 | 3-0 | CH,SI,CH,CB,FC,FB | Splitter (CH) strike | Slider (SI) strike | Slider strike; Splitter strike; Fastball strike; Curveball strike (missed) | Slider strike; Curveball strike (all) |
| 2738 | 3-0 | CB,FB,SL,FB,SI,CB | Cutter (SL) strike | Sweeper (CB) strike | Sweeper strike; Cutter strike (all) | Sweeper strike; Cutter strike; Changeup strike (all) |
| 2750 | 3-0 | CB,SL | Fastball (SL) strike | Splitter (CB) strike | Splitter strike; Fastball strike (all) | Splitter strike; Fastball strike (all) |
| 2765 | 3-0 | FC,SL,FC,FB,CB,CH | Knuckle-curve (CH) strike | Splitter (SL) strike | Two-seam strike; Splitter strike; Fastball strike; Sinker strike; Curveball strike; Knuckle-curve strike (finishes) | Two-seam strike; Splitter strike; Fastball strike; Sinker strike; Curveball strike (missed) |
| 2782 | 3-0 | SI,CH,CB,CB,CH,CB | Sweeper (CH) strike | Splitter (CB) strike | Changeup strike; Sweeper strike (all) | Changeup strike; Splitter strike; Sweeper strike (missed) |
| 2799 | 3-1 | SL,FC,CH | Splitter (SL) strike | Two-seam (CH) strike | Splitter strike; Two-seam strike (all) | Two-seam strike (all) |
| 2836 | 3-1 | CH,FB,FC,FC,SL,SL | Curveball (SL) strike | Changeup (FC) strike | Changeup strike; Curveball strike (missed) | Changeup strike (missed) |
| 2838 | 3-0 | FC,CB,CH,SL,CB | Fastball (CH) strike | Changeup (CB) strike | Splitter strike; Fastball strike; Knuckle-curve strike; Changeup strike (missed) | Splitter strike; Cutter strike; Knuckle-curve strike; Changeup strike (all) |
| 2878 | 3-1 | FC,CB,SI,SI | Sweeper (CB) strike | Curveball (SI) strike | Sweeper strike; Curveball strike (all) | Sweeper strike; Curveball strike (all) |
| 2888 | 3-0 | SL,FB,SI,SL | Knuckle-curve (SL) strike | Curveball (FB) strike | Knuckle-curve strike; Curveball strike; Sweeper strike (missed) | Knuckle-curve strike; Curveball strike; Sweeper strike (missed) |
| 2909 | 3-0 | CH,SL,FC,SI,CH,CB | Slider (CH) strike | Changeup (FC) strike | Slider strike (all) | Slider strike; Changeup strike (all) |
| 2914 | 3-1 | SI,CB,SI,SL,CB | Cutter (CB) strike | Changeup (SI) strike | Changeup strike; Cutter strike; Sinker strike (all) | Changeup strike; Cutter strike; Sinker strike (all) |
| 2916 | 3-0 | FC,SI,FB,CH,FC | Splitter (FB) strike | Fastball (SI) strike | Knuckle-curve strike; Fastball strike; Splitter strike; Two-seam strike; Sweeper strike (all) | Knuckle-curve strike; Fastball strike; Splitter strike; Two-seam strike; Sweeper strike (all) |
| 2946 | 3-0 | FC,SI,FC,SL,CH | Curveball (CH) strike | Fastball (SL) strike | Fastball strike; Curveball strike (all) | Fastball strike (all) |
| 2948 | 3-1 | SI,CB | Slider (CB) strike | Knuckle-curve (SI) strike | Knuckle-curve strike; Slider strike (missed) | Knuckle-curve strike (all) |
| 2952 | 3-0 | FB,SL,SL,CH,SI,FB | Fastball (CH) strike | Sweeper (FB) strike | Fastball strike (all) | Splitter strike; Fastball strike; Changeup strike; Sweeper strike (missed) |
| 2965 | 3-0 | SL,FB,CB,FC,CB,CH | Sweeper (SL) strike | Changeup (CB) strike | Sweeper strike; Changeup strike; Two-seam strike; Curveball strike (all) | Sweeper strike; Changeup strike; Two-seam strike (all) |
| 2989 | 3-0 | FC,CH,SL,CB,FC | Sweeper (SL) strike | Splitter (FC) strike | Splitter strike; Sweeper strike; Changeup strike; Knuckle-curve strike (all) | Splitter strike; Sweeper strike; Changeup strike; Knuckle-curve strike (all) |
| 2992 | 3-0 | FB,CH,FC,FC,FC | Knuckle-curve (CH) strike | Slider (FB) strike | Knuckle-curve strike (all) | Slider strike; Knuckle-curve strike (missed) |
| 2995 | 3-0 | CH,CH,SL,CB,CB,SI | Changeup (SL) strike | Cutter (SI) strike | Changeup strike (all) | Changeup strike; Cutter strike (all) |
| 3026 | 3-0 | CH,SL,CB,SI | Fastball (CB) strike | Cutter (SI) strike | Sinker strike; Changeup strike; Fastball strike; Cutter strike (all) | Sinker strike; Changeup strike; Fastball strike; Cutter strike (all) |
| 3060 | 3-0 | CH,SI,SL,SI,CH | Changeup (CH) strike | Fastball (SI) strike | Changeup strike; Fastball strike; Sinker strike (missed) | Fastball strike; Sinker strike (all) |
| 3065 | 3-0 | FB,SI,FB,SL,CB | Fastball (SL) strike | Knuckle-curve (CB) strike | Fastball strike (all) | Fastball strike; Knuckle-curve strike (all) |
| 3072 | 3-0 | FB,FB,CH | Sinker (CH) strike | Changeup (FB) strike | Sinker strike (all) | Changeup strike; Sinker strike (missed) |
| 3085 | 3-0 | SL,CH,CH,FC,FC,CB | Cutter (CH) strike | Slider (CH) strike | Cutter strike; Slider strike (all) | Cutter strike; Slider strike; Sweeper strike (all) |
| 3089 | 3-0 | CH,FC,FB,CB | Sweeper (FC) strike | Knuckle-curve (CB) strike | Sinker strike; Sweeper strike; Knuckle-curve strike (missed) | Sinker strike; Knuckle-curve strike (all) |
| 3098 | 3-0 | FC,FC,FC,CH | Two-seam (FC) strike | Knuckle-curve (FC) strike | Knuckle-curve strike; Two-seam strike; Slider strike (all) | Knuckle-curve strike; Two-seam strike; Slider strike (all) |
| 3099 | 3-0 | CH,FC | Knuckle-curve (CH) strike | Curveball (FC) strike | Knuckle-curve strike; Curveball strike (all) | Curveball strike (all) |
| 3112 | 3-0 | CB,FC | Sweeper (CB) strike | Slider (FC) strike | Sweeper strike; Slider strike (all) | Sweeper strike; Slider strike (all) |
| 3114 | 3-0 | CH,FB,FC,CH,FB | Curveball (CH) strike | Cutter (CH) strike | Cutter strike; Changeup strike; Fastball strike; Curveball strike; Slider strike (missed) | Cutter strike; Changeup strike; Fastball strike; Slider strike (missed) |
| 3122 | 3-1 | FB,CB,SL,SL,SL | Splitter (CB) strike | Two-seam (FB) strike | Two-seam strike; Splitter strike (all) | Two-seam strike (all) |
| 3141 | 3-0 | CH,CB,SI,CH,CB,SI | Two-seam (CH) strike | Curveball (CB) strike | Two-seam strike; Curveball strike; Changeup strike (all) | Two-seam strike; Curveball strike; Changeup strike (all) |
| 3142 | 3-1 | CH,CH,SI | Changeup (CH) strike | Sweeper (SI) strike | Changeup strike; Sweeper strike (all) | Changeup strike; Sweeper strike (all) |
| 3184 | 3-0 | CB,CB,SI,FB,FB | Splitter (CB) strike | Knuckle-curve (FB) strike | Sinker strike; Splitter strike; Fastball strike; Knuckle-curve strike; Changeup strike (all) | Sinker strike; Fastball strike; Knuckle-curve strike; Changeup strike (all) |
| 3190 | 3-0 | CH,FB,FC,FB,FB,FB | Knuckle-curve (CH) strike | Curveball (FC) strike | Knuckle-curve strike; Fastball strike; Curveball strike; Slider strike; Splitter strike (finishes) | Fastball strike; Curveball strike; Slider strike; Splitter strike (all) |
| 3202 | 3-0 | CB,CH | Splitter (CH) strike | Changeup (CB) strike | Changeup strike; Splitter strike (missed) | Changeup strike (missed) |
| 3215 | 3-0 | CH,SI,SI,FC,FC | Sweeper (CH) strike | Two-seam (SI) strike | Sweeper strike; Two-seam strike; Cutter strike (missed) | Two-seam strike; Cutter strike (all) |
| 3222 | 3-0 | CH,SI | Knuckle-curve (CH) strike | Fastball (SI) strike | Knuckle-curve strike; Fastball strike (all) | Fastball strike (all) |
| 3236 | 3-0 | FB,CH,SI,CH | Knuckle-curve (CH) strike | Curveball (FB) strike | Knuckle-curve strike (all) | Curveball strike; Knuckle-curve strike; Cutter strike (missed) |
| 3254 | 3-0 | FC,FC,SI,SL,FB | Splitter (SL) strike | Changeup (FC) strike | Changeup strike; Splitter strike (all) | Fastball strike; Changeup strike; Sweeper strike; Splitter strike (all) |
| 3259 | 3-1 | CB,CH,FB | Knuckle-curve (CB) strike | Slider (FB) strike | Knuckle-curve strike; Slider strike (missed) | Slider strike (all) |
| 3267 | 3-0 | SL,FB,FB,CB,CB,SL | Fastball (SL) strike | Two-seam (FB) strike | Two-seam strike; Fastball strike (missed) | Two-seam strike (all) |
| 3280 | 3-0 | CH,FC | Sweeper (CH) strike | Changeup (FC) strike | Sweeper strike; Changeup strike (all) | Sweeper strike; Changeup strike (all) |
| 3283 | 3-0 | FC,FB,CB,SL,CH,CB | Splitter (SL) strike | Slider (CB) strike | Cutter strike; Slider strike; Splitter strike (all) | Cutter strike; Slider strike; Splitter strike; Two-seam strike (all) |
| 3331 | 3-0 | SI,FB,SL,SI,CH | Fastball (CH) strike | Slider (FB) strike | Slider strike; Changeup strike; Fastball strike (all) | Slider strike (all) |
| 3365 | 3-0 | FC,FB,FC,CH | Sweeper (CH) strike | Sinker (FC) strike | Sweeper strike (all) | Sinker strike; Sweeper strike (all) |
| 3376 | 3-0 | SL,SI,CB,FC,FB,CB | Two-seam (SL) strike | Cutter (CB) strike | Two-seam strike; Splitter strike (all) | Two-seam strike; Knuckle-curve strike; Splitter strike; Slider strike; Cutter strike (missed) |
| 3419 | 3-1 | SL,SI,SI,CB,SI | Sinker (SL) strike | Changeup (SI) strike | Sinker strike; Changeup strike (all) | Sinker strike; Changeup strike (all) |
| 3426 | 3-1 | CB,FC,CB,FC,CH | Sweeper (CB) strike | Slider (CH) strike | Sweeper strike; Slider strike (missed) | Slider strike (all) |
| 3430 | 3-0 | FB,FC,CH,SI,SL | Splitter (CH) strike | Cutter (FB) strike | Cutter strike; Splitter strike; Sinker strike (missed) | Cutter strike; Sinker strike (all) |
| 3434 | 3-0 | CH,SI,FB | Sinker (CH) strike | Fastball (SI) strike | Sinker strike; Fastball strike; Splitter strike (all) | Sinker strike; Fastball strike; Splitter strike (all) |
| 3462 | 3-0 | SL,FC,FC,SI | Sinker (SL) strike | Sweeper (FC) strike | Sinker strike; Sweeper strike (all) | Sinker strike; Sweeper strike; Cutter strike (all) |
| 3486 | 3-0 | FB,FB,SI,FC,SL | Curveball (SI) strike | Sweeper (FB) strike | Sweeper strike; Curveball strike; Slider strike (all) | Sweeper strike; Curveball strike; Slider strike (all) |
| 3488 | 3-0 | FC,CH,CH,FB | Curveball (CH) strike | Knuckle-curve (FB) strike | Curveball strike; Knuckle-curve strike (missed) | Knuckle-curve strike (all) |
| 3502 | 3-0 | FB,FB,FC,CH | Fastball (CH) strike | Changeup (FB) strike | Changeup strike; Fastball strike (missed) | Changeup strike (all) |
| 3510 | 3-0 | CH,SL,FB,FC | Cutter (CH) strike | Curveball (SL) strike | Cutter strike; Curveball strike (missed) | Curveball strike; Two-seam strike; Slider strike (all) |
| 3524 | 3-0 | CH,FB,CH,CH,SL | Fastball (CH) strike | Curveball (CH) strike | Curveball strike; Fastball strike (all) | Curveball strike; Fastball strike (all) |
| 3546 | 3-0 | SI,FB,CH | Changeup (CH) strike | Curveball (FB) strike | Sweeper strike; Curveball strike; Changeup strike (all) | Sweeper strike; Curveball strike; Changeup strike (all) |
| 3548 | 3-0 | CB,SL,CH,FB,CB | Two-seam (SL) strike | Fastball (CB) strike | Two-seam strike; Fastball strike (all) | Fastball strike (all) |
| 3589 | 3-1 | SL,SI,SI,FC,CB | Splitter (SL) strike | Sweeper (SI) strike | Splitter strike; Sweeper strike; Fastball strike (all) | Splitter strike; Sweeper strike (all) |
| 3597 | 3-0 | SI,CH,SL | Sinker (CH) strike | Curveball (SI) strike | Curveball strike; Sinker strike; Knuckle-curve strike (all) | Curveball strike; Sinker strike; Knuckle-curve strike (all) |
| 3605 | 3-0 | SL,CH,SI,CH | Cutter (CH) strike | Sinker (SI) strike | Cutter strike (all) | Cutter strike; Sinker strike (missed) |
| 3611 | 3-0 | FB,CB,SL | Sinker (SL) strike | Cutter (CB) strike | Two-seam strike; Cutter strike; Sinker strike (missed) | Two-seam strike; Cutter strike; Sinker strike (missed) |
| 3619 | 3-0 | SL,FB,FB,CB,SI,CH | Fastball (SL) strike | Two-seam (FB) strike | Fastball strike; Two-seam strike; Slider strike; Sweeper strike; Knuckle-curve strike (missed) | Two-seam strike; Slider strike; Sweeper strike; Knuckle-curve strike (all) |
| 3640 | 3-0 | CH,FC,CH,SI,CB | Slider (CH) strike | Curveball (CB) strike | Slider strike (all) | Slider strike; Curveball strike (missed) |
| 3645 | 3-0 | CH,FB,SL,FC,SL | Splitter (CH) strike | Cutter (FB) strike | Splitter strike; Cutter strike; Knuckle-curve strike (all) | Cutter strike; Knuckle-curve strike (all) |
| 3702 | 3-1 | SI,SL,CB,SL,SL | Splitter (SL) strike | Sweeper (SI) strike | Sweeper strike; Splitter strike (missed) | Sweeper strike (all) |
| 3709 | 3-0 | FC,CB,CH,FB,CH | Splitter (CH) strike | Fastball (CB) strike | Splitter strike (all) | Fastball strike; Splitter strike (all) |
| 3716 | 3-0 | CH,CH,CB,CB,FB | Fastball (CH) strike | Sinker (FB) strike | Curveball strike; Fastball strike; Two-seam strike; Splitter strike; Sinker strike (missed) | Two-seam strike; Splitter strike; Sinker strike (all) |
| 3722 | 3-0 | CH,SI,SI,FB | Curveball (CH) strike | Splitter (FB) strike | Curveball strike; Splitter strike (all) | Splitter strike (all) |
| 3729 | 3-0 | CB,CH,SI,CH,SI,SI | Knuckle-curve (SI) strike | Splitter (CB) strike | Splitter strike; Knuckle-curve strike (missed) | Splitter strike; Knuckle-curve strike (missed) |
| 3737 | 3-0 | SL,CB | Changeup (SL) strike | Fastball (CB) strike | Changeup strike (all) | Changeup strike; Fastball strike (all) |
| 3755 | 3-1 | SL,SL,CH,SI,SL | Curveball (CH) strike | Changeup (SL) strike | Changeup strike; Curveball strike (all) | Changeup strike; Curveball strike (all) |
| 3765 | 3-0 | CB,CB,SI | Two-seam (SI) strike | Sweeper (CB) strike | Cutter strike; Sweeper strike; Two-seam strike (all) | Cutter strike; Sweeper strike; Two-seam strike (all) |
| 3808 | 3-0 | CH,SL,CB,FC | Curveball (SL) strike | Cutter (CB) strike | Curveball strike; Cutter strike; Fastball strike (all) | Cutter strike; Fastball strike (all) |
| 3818 | 3-0 | SI,CH,FC,FB | Slider (CH) strike | Cutter (SI) strike | Cutter strike; Slider strike; Splitter strike; Sinker strike (all) | Cutter strike; Slider strike; Splitter strike; Sinker strike (all) |
| 3845 | 3-0 | CH,FB | Knuckle-curve (CH) strike | Sweeper (FB) strike | Knuckle-curve strike; Sweeper strike (all) | Sweeper strike (all) |
| 3850 | 3-0 | SL,SL,FC,CB,CB | Knuckle-curve (FC) strike | Slider (CB) strike | Knuckle-curve strike; Slider strike (missed) | Slider strike (all) |
| 3857 | 3-0 | SI,SL,CH,FB,CH,SL | Curveball (CH) strike | Splitter (CH) strike | Sinker strike; Splitter strike; Curveball strike (all) | Sinker strike; Splitter strike; Curveball strike (all) |
| 3902 | 3-1 | SL,FC | Slider (SL) strike | Cutter (FC) strike | Slider strike; Cutter strike (all) | Slider strike; Cutter strike (all) |
| 3960 | 3-1 | FC,CH,CB,SI | Fastball (CH) strike | Changeup (SI) strike | Fastball strike; Changeup strike (all) | Fastball strike; Changeup strike (all) |
| 3969 | 3-1 | CH,SL,SI,CB | Sweeper (CB) strike | Cutter (SI) strike | Sweeper strike (all) | Cutter strike; Sweeper strike (all) |
| 3995 | 3-1 | FB,CB,FC,CB,SL | Cutter (CB) strike | Slider (FC) strike | Cutter strike; Slider strike (missed) | Slider strike (all) |
