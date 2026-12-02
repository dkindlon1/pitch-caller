# V1.4 effect × level table (amendment 3), Dec 2

**What this is.** Before any fit claims anything, this table says, for every effect in the proposal and the logic review,
whether each level's data can measure it. Built from the B0 data inventory (`hitter_data/v14_inventory.py`; full numbers
in `$PITCHIQ_DATA/fits/v14/inventory_v14.md`; manifest `fits_manifests/v14/b0_inventory.json`). Seasons through 2025
only. 2026 is never read.

## 1. The data, level by level

Coverage is the % of pitches that have the field. Two exceptions: contact type is the % of balls in play, and college
order and count are the % of plate appearances that carry the pitch letters.

| Source | Level | Seasons | Games | Pitches | Pitch type | Velo | Location | Order | Count | Result | Bat hand | Pitcher id | Batter id | Catcher id | Contact type |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Statcast | MLB | 2008–2025 | 42,200 | 12.4 M | 99 | 99 | 99 | 100 | 100 | 100 | 100 | 100 | 100 | 100 (`fielder_2`) | 100 |
| Statcast | AAA | 2023–2025 | 6,592 | 2.0 M | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| Statcast | Single-A | 2021–2025 | 3,164 | 0.93 M | 88 | 88 | 88 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| MLB Stats API | AAA | 2005–2025 | 56,000 | 16.1 M | 15 | 15 | 15 | 100 | 100 | 100 | 100 | 100 | 100 | 0 | 100 |
| MLB Stats API | AA / A+ / ROK | 2005–2025 | 135,000 | 27.5 M | 0 | 0 | 0 | 100 | 100 | 100 | 100 | 100 | 100 | 0 | 100 |
| MLB Stats API | Single-A | 2005–2025 | 40,700 | 8.7 M | 10 | 10 | 10 | 100 | 100 | 100 | 100 | 100 | 100 | 0 | 100 |
| Box-score play-by-play | D1 | 1995–2025 | 109,700 | 15.6 M | 0 | 0 | 0 | 47 | 47 | 100 | 41 | 100 (name) | 100 (name) | 100 (starter, lineup) | 100 |
| Box-score play-by-play | D2 | 2004–2025 | 50,800 | 4.8 M | 0 | 0 | 0 | 30 | 30 | 100 | 54 | 100 (name) | 100 (name) | 100 (starter) | 100 |
| Box-score play-by-play | D3 | 2001–2025 | 55,000 | 1.8 M | 0 | 0 | 0 | 10 | 10 | 100 | 42 | 99 (name) | 100 (name) | 99 (starter) | 100 |
| Perfect Game | HS / travel | 2022–2025 | 17,730 | 3.8 M | 98 | 94 | **0** | 100 | 82 | 100 | 97 | 100 | 100 | **0** | 100 |

**What follows:**
- **MLB:** has everything except where the catcher set up (aim). Bat tracking (bat speed, swing path tilt, attack angle)
  covers 42% of swings in 2023 and 93–97% in 2024–25. Batter position at the plate (crowding) is on 45% of 2025 pitches.
  Wild pitches and passed balls aren't on the pitch rows, but Retrosheet (1988–2025) labels them by pitch.
- **AAA and Single-A Statcast:** location, movement, velocity and pitch type, but no bat tracking. Single-A covers only
  the parks with Statcast (~33% of the schedule, Florida State League).
- **AA / A+ / ROK:** pitch order, count, result and hands only. That's the same information college has.
- **College:** ball / strike / foul / in-play by count, for the PAs that carry the letters (D1 47%, D2 30%, D3 10%). No
  pitch type, velocity or location. Pitcher and batter are names (team + name). The catcher is the lineup's starting
  catcher; a mid-game catching change isn't seen. Wild pitches and passed balls are in the play text.
- **HS / travel:** pitch type (98%), velocity (94%), pitch order, count, result and hands, with real pitcher and batter
  ids. **No location and no catcher.** Hit direction is in the play text (`bip_dir`).

## 2. The effect × level table

**Legend:**
- **M**: measurable (the data has the fields).
- **M\***: measurable through a stated proxy.
- **B ← X**: borrowed from level X, with shrinkage κ toward zero. κ comes from B7's cross-level fit (how much the level's
  own count terms move from MLB). Until B7 lands, κ = 0.5, and the effect is capped at 2× on a call's odds either way.
- **N**: not identifiable. It becomes a bounded rule: ≤ 2× on a call's odds, and it needs Drew's sign-off.

MiLB = AAA + Single-A Statcast. AA / A+ / ROK are used only where college-type fields suffice: count, order, outcome,
hands.

| Effect | MLB | MiLB (AAA, A) | D1 | D2 | D3 | HS / travel | Fields it needs; notes |
|---|---|---|---|---|---|---|---|
| Tunneling (vs previous pitch; vs main fastball) | M | M | B ← MiLB | B ← MiLB | B ← MiLB | B ← MiLB (A first) | Release point, movement, location, order. Only Statcast has them. |
| Eye level (height change pitch to pitch) | M | M | B ← MiLB | B ← MiLB | B ← MiLB | B ← MiLB | Location + order |
| Speed-change direction (fast→slow vs slow→fast) | M | M | B ← HS + MiLB | B ← HS + MiLB | B ← HS + MiLB | **M** | Velocity or type + order. HS has both (velocity 94%). |
| Doubling up (same pitch twice) | M | M | B ← HS + MiLB | B ← HS + MiLB | B ← HS + MiLB | **M** | Type + order |
| Crossover (FB down-away → CH up-in) | M | M | B ← MiLB | B ← MiLB | B ← MiLB | B ← MiLB | Type + location + order. Needs location. |
| Pitching backward (breaking at 0-0 / hitter's counts) | M | M | B ← HS + MiLB | B ← HS + MiLB | B ← HS + MiLB | **M** | Type + count |
| Count path (e.g. 3-2 via 0-2 vs via 3-0) | M | M | **M** | **M** | **M** (1.8 M pitches on lettered PAs) | **M** | Count + order. College letters carry the path. |
| Times through the order / hitter learning | M | M | **M** (outcomes only, no types) | **M** | **M** | **M** | Pitcher id + batter id + game order |
| Platoon | M | M | **M** (41% of PAs have bat hand) | **M** (54%) | **M** (42%) | **M** (97%) | Pitcher hand + batter hand |
| Pitch vs opposite side (plus_opp: CH / SL vs opposite hand) | M | M | B ← HS + MiLB | B ← HS + MiLB | B ← HS + MiLB | **M** | Type + hands |
| Riding fastball up with two strikes | M | M | B ← MiLB | B ← MiLB | B ← MiLB | B ← MiLB (A) | Movement (`pfx_z`) + height. HS has neither. |
| Ground balls by location | M | M | B ← MiLB (GB by count is M) | B ← MiLB | B ← MiLB | B ← MiLB (GB rate by kind and count is M) | Batted-ball type + location |
| Wild pitch / passed ball by **height** | M (Retrosheet WP / PB pitch + Statcast height) | M\* (runner advance on a non-contact pitch; steals mixed in) | **N** (no height) | **N** | **N** | **N** (kind as a proxy for height: M\*) | Height + a per-pitch WP / PB label |
| Wild pitch / passed ball by **catcher** | M (`fielder_2`) | M (`fielder_2`, proxy labels) | **M** (starting catcher; WP / PB per game from text) | **M** | **M** | **N** (no catcher) | Catcher id + WP / PB |
| Miss spread (aim vs landing) | M\* **inferred** (mixture over likely aims) | M\* **inferred** | B ← MiLB | B ← MiLB | B ← MiLB | B ← MiLB (A) | No public data has the aim. PitchIQ logs not used (Drew, Dec 2). |
| Crowding (batter's distance off the plate) | M (2025, 45% of pitches) | N (not in the MiLB pull) | N → bound | N → bound | N → bound | N → bound | Batter position (Statcast 2025) |
| Swing path (flat / lift) | M (bat tracking 2024–25) | N | N → bound | N → bound | N → bound | N → bound | Bat tracking is MLB only |
| Timing reads (late / early) | M\* (spray direction × pitch speed on contact) | M\* (spray `hc_x`) | M\* (hit direction in text; no types) | M\* | M\* | M\* (hit direction + kind + velocity) | No data records "late". The proxy is pull vs opposite field on contact, by pitch speed. |
| Velocity today vs normal | M | M | **N** (no radar) → optional input, bounded | N | N | **M** (94% velocity) | Velocity + pitcher id + game |
| "Landed so far today" | M | M | **M\*** (ball / strike so far, no kinds) | M\* | M\* | **M** (by kind) | Result + order + pitcher id (+ type) |
| Hitter guessing sharpness | M | M | B ← HS / MiLB | B ← HS / MiLB | B ← HS / MiLB | **M\*** (types, no location) | Swing decision vs the pitcher's count mix (B6) |
| Hit hard to one side → other side (logic call) | M | M | M\* (hit direction + hit type; "hard" = line drive / extra-base hit) | M\* | M\* | M\* (same) | Spray + exit velocity at MLB; text elsewhere |
| Got a whiff there → go back (went back) | M (same type, same zone) | M | N (no type) → bound | N → bound | N → bound | **M** (same kind; no spot) | Type (+ location for "same spot") |
| Hitter chase zones | M | M | N → bound | N → bound | N → bound | N → bound | Needs location |
| Steal threat: delivery time vs pitch type | M\* (pitch type vs SB; no delivery time) | M\* | N → bound (delivery time is a coach input) | N | N | M\* (pitch type vs SB rows) | No source has the pitcher's delivery time; pitch-type effects are measurable. |
| 0-2 HBP risk | M (HBP by count, type, location) | M | M (HBP by count) | M | M | **M** (HBP by count × kind) | HBP + count (+ type / location) |
| Runner on 3rd, < 2 outs: strikeout / popup value | M | M | **M** (run values by outcome) | **M** | **M** | **M** | Base-out + outcome + runs |
| First base open, weaker hitter on deck | sim only | sim only | sim only | sim only | sim only | sim only | A coach toggle, tested in sims (Drew) |
| 2-2 attack vs chase | M | M | **M\*** (2-2 outcomes; no zone, so attack vs chase can't be split directly) | M\* | M\* | M\* (by kind; no zone) | Location tells zone from chase; elsewhere only the outcome |

## 3. How this binds the rest of the work

- **B1 (HS)** fits only M cells:
  - count × kind;
  - velocity, relative and absolute;
  - velocity today;
  - landed so far today;
  - platoon;
  - pitcher and batter effects.
- **B2 (college)** fits only count-level outcomes with pitcher and batter effects. Every pitch-type effect at college is
  borrowed.
- **B3 (WP / PB)** reports height where it's identifiable (MLB; MiLB by proxy). At college and HS it says height is not
  identifiable. It reports catcher where a catcher exists (MLB, MiLB, college).
- **B5 (pre-registered tests)** runs each idea only at levels marked M or M\* here.
- **B6 (sharpness)** gives one number per level for MLB, MiLB and HS. College is borrowed.
- **B7** sets κ (how much each level borrows). The miss spread is labelled "inferred" everywhere.
- **Every N cell** becomes a bounded term: ≤ 2× on a call's odds, with Drew's sign-off, and listed in the V1.4 public
  table as a **rule**.
