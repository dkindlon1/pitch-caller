# Every logic call in the engine, checked against research (Dec 2)

**Verdicts:**
- ✅ **Backed:** research supports it.
- ❌ **Not backed:** research points the other way, or it's a patch V1.4 replaces.
- 🔍 **Review:** mixed, thin or untested evidence. It gets measured on our data, and anything that is Drew's rule comes back
  to him with the numbers.

Every ✅ is still measured on our own data in V1.4. The research says the direction; the data sets the size at each
level.

## Hard rules

| Rule | Verdict | Evidence | V1.4 |
|---|---|---|---|
| No chase at 3-0 / 3-1 | ✅ | A ball costs the most here: hitters produce 1.73× (3-0) and 1.47× (3-1) their normal wOBA after these counts (FanGraphs). At 3-0 MLB hitters swing only 11% of the time. | Stays hard |
| Attack the zone at 2-2 (no chase) | 🔍 **leans no** | After 2-2, MLB pitchers have a 38% strikeout rate with two balls to spare (The Analyst). Out-of-zone breaking balls are the most effective two-strike pitch (FanGraphs community). Average two-strike chase rate on spin is 41% (SI). A ball at 2-2 only makes it 3-2. | **Drew's call.** We show him the 2-2 numbers per level (at HS, walks cost more and hitters may chase less) |
| Shake-off respected; 2nd shake-off is a hard switch | ✅ | An authority rule, not a statistics claim; nothing contradicts it | Stays hard |
| Confidence cutoff (his trust in a pitch today) | ✅ | Pitcher form within a game is real: the hot hand shows up in baseball across all 10 stat categories tested (Management Science), and hot pitchers get more called strikes (FiveThirtyEight) | Stays hard |
| Not landing today → it gives way | ✅ | Same evidence: today's form carries | Stays hard; decided on a smooth estimate |
| Mashed (a fastball height hit hard twice today) | 🔍 | Hitter hot-hand research is weak to none: one study found the effect real but too small to matter (BP); another found no batter hot hand (Berkeley). Two hard-hit balls may be noise. Location-specific damage within a game is untested. | **Drew's call.** We measure it on our data |
| Pitch cap and fatigue | ✅ | Pitch Smart (MLB / USA Baseball): ages 15–16 max 95 pitches, 17–18 max 105, with required rest by count. States have had to set HS limits since 2017. | Stays hard. **New:** use the age / state limit as the cap and warn on required rest days |
| HS / travel 72% fastball at 2-0 / 3-1 | 🔍 | The modern view questions "fastball count = fastball" (Red Sox pitching coach) | Already decided: the data decides |
| HS fastball floor; college hitter's-count floor | ❌ | Forces the output; decides ~30% of HS calls | Deleted |
| Read cap and hot cap | ❌ | Patches on oversized bonuses | Deleted; 2× bound instead |

## Judgment calls (coaching reads)

| Read | Verdict | Evidence | V1.4 |
|---|---|---|---|
| Late on the fastball → fastball up or in | 🔍 | Sources split: the classic catcher's view says a curve or change catches a hitter behind the fastball (SABR) | Measured per level |
| Out front on off-speed → stay soft and down | ✅ | Timing disruption is the core of pitching ("hitting is timing"); keeping an early hitter early fits | Measured |
| Crowds the plate → fastball in | ✅ | Standing closer improves contact (BP / FanGraphs), and crowding trades outer-half coverage for being jammed inside. Statcast now measures distance off the plate. | Measured (MLB stance data) |
| Fouled straight back → not that pitch there again | 🔍 **leans no** | "Straight back means he was on it" is called an article of faith (FanGraphs). Foul-ball studies find little predictive value. | Measured; bounded at 2× until then |
| Hit hard to one side → go to the other side | 🔍 | No direct research; batter in-game hot hand is weak | Measured; bounded at 2× |
| Got a whiff there → go back to it | 🔍 | Pitchers do repeat after whiffs (Baylor / UCSAS), and hitters sometimes wrongly expect no repeat (FanGraphs, CH-CH). Same pitch, same spot is untested. | Tested with "doubling up" |
| Pitch is hot today → lean on it | ✅ | The pitcher hot hand is real (FiveThirtyEight, Management Science) | Smooth form estimate, no bonus |
| Plus changeup away / slider at the back foot vs opposite side | ✅ | The platoon logic is standard (a changeup gives a pitcher a weapon vs opposite-handed hitters: BP on Castillo) | Measured; the V1.3 size was wrong (85–95% early) |
| Riding fastball up with two strikes | ✅ | The elevated fastball as a putaway pitch ("high, but not too high": Giolito) | Measured by shape and height |
| Ground-ball credit, double play on (runner on 1st, < 2 outs) | ✅ | The classic double-play spot | Measured by the in-play model |
| Ground-ball credit, runner on 3rd, < 2 outs | ❌ (unless the infield is in) | With a runner on 3rd and fewer than 2 outs, pitchers want a strikeout or a popup, because an out in play can score the run (BP). With the infield back, a ground ball usually scores him. | **Fixed:** strikeout / popup value; a ground ball only with the infield in |
| Swing path (flat / lift) | ✅ | Bat tracking: swings flatten on high pitches and steepen on low ones, and attack angle drives grounders vs flies (Statcast) | Measured (MLB bat tracking) |
| Aggressive / patient hitter | ✅ | Chasers chase above and below the zone alike, and pitchers already target it (FanGraphs) | Measured |

## Count and game logic

| Logic | Verdict | Evidence | V1.4 |
|---|---|---|---|
| Strike one matters most | ✅ | About 200 OPS points between starting 0-1 and 1-0 (theScore) | Through the fitted count values |
| 3-0: throw a strike (tightest mix) | ✅ | Hitters take 89% at 3-0 | From the game, not a patch |
| 0-2: chase pitches allowed | ✅ | Out-of-zone breaking / off-speed is the best 0-2 and 1-2 pitch, and wasting one costs little (FanGraphs) | Unchanged. **New:** no high-HBP-risk pitch at 0-2 ("the worst pitch in baseball") |
| No third-time-through cliff (smooth familiarity) | ✅ | The penalty comes mostly from the best hitters learning (SABR 2025) | Familiarity by hitter quality |
| Running game (steal cost) | ✅ | Pitchers throw ~2.5% fewer breaking balls with a runner on 1st (Yale). Success tracks delivery time more than pitch speed (SIS, FanGraphs). | Measured; delivery time / slide step as the main input |
| Infield in | ✅ | Ground balls get through and the runner scores | Unchanged |
| Win probability late | ✅ | Standard | Unchanged |
| Big-spot tightening | 🔍 | The leverage idea is right, but it's an on/off switch | Replaced by the win-probability objective plus the game |
| 3-2 with the bases loaded, no chase | ✅ | A walk forces in a run | Priced by the run values |
| Hitters guess | ✅ | Evidence that hitters guess, which makes pitch calling a real skill (SABR 2025) | The adaptive hitter |

## New logic calls the research turned up (to test)

1. **Runner on 3rd, < 2 outs: go for the strikeout or popup** (replaces the wrong half of the ground-ball rule).
2. **Velocity today vs his normal as a form signal.** Hot streaks were detected through fastball velocity (FiveThirtyEight).
   The engine already takes a radar reading; V1.4 uses it in part B.
3. **Hitter-specific chase zones.** Chasers chase both above and below the zone (FanGraphs).
4. **Pitch-count limits and rest days by age and state** (Pitch Smart; NFHS-mandated state limits).
5. **No high-HBP-risk pitch at 0-2.**
6. **Steal threat: delivery time matters more than pitch type.**
7. **First base open with a weaker hitter on deck: expand the zone.** Not researched yet; tested on the data.

## Decisions for Drew (his rules where the evidence leans against or is thin)

- **2-2 "attack the zone":** the evidence leans against it at MLB. Keep it hard, make it level-specific, or let the data
  decide?
- **Mashed:** keep it hard, or let the data decide?
- **"Fouled straight back":** keep it (bounded at 2×), or drop it?

## Drew's rulings (Dec 2, after this review)

**The principle:** most calls aren't yes / no. A read rarely picks the pitch by itself; it passes the decision to the
next factors. The layers are:
1. the level;
2. the pitcher's own history;
3. what's working today.

This is how V1.4 is built: part A by level, the per-pitcher learner as a prior, and part B for today.

| Item | Ruling | V1.4 |
|---|---|---|
| Ground-ball credit, runner on 3rd, < 2 outs | Remove it | Removed. Strikeout / popup value comes from the run math. Any extra fly-ball lean is a small, low-weight term (fly balls are a danger zone too). |
| Late on the fastball | Split: it's evidence, not a pick | It shifts his timing belief. Whether that means fastball or soft is decided by what's working: a plus slider landing today → soft; the fastball working → fastball. |
| Hit hard to one side | Let the data decide | Measured; ≤ 2× until then |
| Attack the zone at 2-2 | **No longer a hard rule.** It depends on the level (an MLB pitcher can repeat a strike more easily than an HS or travel pitcher), then his history, then today | Soft: valued per level by the game, the pitcher's command and today's landing |
| Mashed | **No longer a hard rule.** Take what happened into account (a hard extra-base hit shouldn't be ignored), but it may be noise | Evidence with a small weight (≤ 2×), never a block |
| Fouled straight back | **Dropped** (a foul can be timing or what he's sitting on) | Removed |
| Velocity vs normal | Many fields have no radar | Optional: used only when radar is entered. The pitcher's own "feels on / off" can be an optional tap. |
| Hitter-specific chase zones | Important, but needs history | Built from saved history on the hitter when it exists, plus in-game evidence once there's enough; otherwise level averages |
| No high-HBP-risk pitch at 0-2 | Yes (don't hand him a free base when you're way ahead) | Priced: the HBP chance by spot is already modeled; at 0-2 its cost is weighed against the chase |
| Steal threat | Delivery time matters, pitch type barely | Delivery time / slide step is the input; pitch-type effects only as the data shows |
| First base open, weaker hitter on deck | The coach has to choose it | A coach toggle ("careful with this hitter"), tested in sims first |

## New from Drew: the engine is too picky about location

**Drew:** pitchers mostly aim for a broad area and miss within it. The engine calls exact spots more often than real
pitching works. Exact spots should exist, but be less common.

**V1.3 measured** (all 98 graded rows, share of called mix by target):
- middle 38.5%, down-middle 19.5%;
- down-away 37.1%;
- other corners 4%;
- chase 1%.

So 41% of calls go to a corner, almost all down-away.

**V1.4:**
1. **The miss model is fit per level from data,** so aiming at a corner with HS command honestly costs what it costs (more
   balls, more misses over the plate).
2. **Broad targets by default:** the zone, a half (down, up, glove side, arm side) or middle. An exact corner is called
   only when it clearly beats the broad target for this pitcher's command and today's landing.
3. **The coach can still pick an exact spot** any time.
4. **The screen and watch show the target as an area,** sized to his command, not a dot.

## What our data said (desktop B5 to B7, Dec 2, pre-registered, confirmed on 2025)
Source: `REPORT_v14_desktop_data_2026-12-02.md`, `fits/v14/prereg_results_v14.json`. 36 of 65 test × level cells
confirmed.

| Item | Data verdict | V1.4 |
|---|---|---|
| Doubling up (same pitch twice) | **Confirmed:** more whiffs, every level with pitch types | V1.3's hand-set repetition penalty points the wrong way → replaced by the measured effect |
| Second fastball in a row | **Confirmed:** more whiffs than a fastball after off-speed | Speed-change direction measured, not assumed |
| Breaking balls vs fastball for strikes | **Confirmed:** breaking balls land for strikes less often at 0-0, 2-0, 2-1, 3-1 (pooled). 3-0 is the get-me-over exception. | The ranked list defaults to the fastball; Drew's 3-0 rule handles the exception |
| Late on the fastball | **Confirmed at MLB and HS:** staying hard beats going soft for whiffs | The read leans hard by the measured amount; what's working today can still override (Drew's "next factors") |
| Front / back door | **Confirmed:** big effect on called strikes (needs location → borrowed into HS / college) | S5 comes back as a measured effect |
| Away from the side he just hit hard | **Confirmed** (MLB, minors) | Measured; borrowed into HS / college |
| Go back to the pitch he whiffed on | **Confirmed** (partly his own weakness on it) | Measured |
| Runner on 3rd, < 2 outs | **Confirmed:** a K / popup saves 0.2–0.3 runs over a ground-ball out | Backs removing the R3 ground-ball credit |
| 2-2 attack vs chase | **Confirmed:** out of the zone at 2-2 costs 0.03–0.06 runs vs in the zone, more at lower levels (MLB / AAA / A) | **Drew's original "attack the zone at 2-2" instinct is backed by our data**, more so at lower levels. It stays soft, but the data leans toward attacking, strongest at HS (borrowed: HS has no location) |
| Count path | **Confirmed:** MLB hitters from 0-2 swing more at 3-2; HS hitters the opposite | Measured per level |
| 0-2 HBP | **Confirmed** at MLB / AAA | Priced |
| Crossover, third time × best hitters, chase above vs below, most college tests | **Not confirmed** | Not added. Hitter chase zones wait for real hitter history. |
| Hitter guessing sharpness (B6) | **Not identifiable** from this data (pitcher selection drives the estimates) | A stated prior, set from real usage, the sims and the real-data replay; reported as such |
| Wild pitches (B3) | MLB: in the dirt ≈ 60× the lower zone; catcher ×2 on passed balls. HS: neither measurable. | Borrowed shape into HS, shrunk; college uses the catcher effect |
| Levels (B7) | Count patterns for swings and called strikes differ by level and borrow almost nothing | Each level keeps its own count model (Drew's point) |
| Miss spread (B7, inferred, upper bound) | ~1 SD ≈ 7–9 × 9–10 in at MLB, wider in the minors; command tier changes it by only 0.3–1.3 in | Strong support for broad targets: exact-corner aiming is rarely realistic |
| Landed so far today | Strong at 2-0 / 3-1 (−6 to −9 points of ball rate); the 3-0 off-speed slopes are noisy | Drew's 3-0 rule uses today's strike counts for "how sure", with 3-0 pooled with the other hitter's counts (Claude's engineering call) |

## The three groups (Drew, Dec 2, 17:13)
**Drew's rule:** an idea that is sound baseball logic stays in unless the data clearly shows it hurts.
- **Group 1, proven by data:** used at the strength the data measured. At a level whose data can't measure it, it falls
  under the Group 2 limits there.
- **Group 2, logical but unproven:** a small nudge, labelled "logic, unproven", and re-tested as data grows.
  - **Each** Group 2 idea moves a pitch's odds at most **1.5×**.
  - **All** Group 2 ideas on one call together move it at most **2×**.
- **Group 3, contradicted by data (or dropped by Drew):** out.

| Idea | Group | Where proven / why |
|---|---|---|
| Doubling up (same pitch twice) | 1 | MLB, AAA, A, HS |
| Second fastball in a row | 1 | MLB, AAA, A, HS |
| Late on the fastball → stay hard | 1 | MLB, HS (the "next factors" still apply) |
| Went back after a whiff | 1 | MLB, AAA, A, HS |
| Away from the side he hit hard | 1 at MLB / minors; 2 at HS / college | Needs location |
| Front / back door | 1 at MLB / minors; 2 at HS / college | Needs location |
| Tunnel to his fastball | 1 at the minors (small); 2 elsewhere | AAA, A confirmed; MLB not in 2025 |
| Count path (3-2 via 0-2 vs 3-0) | 1 at MLB and HS (opposite signs); 3 at college | College measured a clean zero on 1.8M pitches |
| 2-2 attack the zone | 1 at MLB / minors; 2 at HS | The trend says strongest at lower levels; HS has no location |
| 0-2 hit-by-pitch risk | 1 at MLB / AAA; 2 at HS / college | |
| Runner on 3rd, < 2 outs: K / popup over a ground ball | 1 | MLB, HS, D1 (run values) |
| Ground ball with a double play on | 1 | Through the fitted in-play model and run values |
| What's working today (landed so far) | 1 | HS (strong at 2-0 / 3-1) |
| Breaking balls land for strikes less than the fastball (0-0, 2-0, 2-1, 3-1) | 1 | MLB, minors, HS |
| Eye level, familiarity / times through the order, aggressive / patient hitter | 1 | Already fitted (MLB / HS) |
| Crossover | 2 | Right direction, too thin to confirm |
| Third time through × best hitters | 2 | Mixed, not clearly negative |
| Hitter chase zones (above vs below) | 2 | Positive in the fit seasons, not confirmed in 2025; needs hitter history (later release) |
| Steal threat: delivery time over pitch type | 2 | Can't be tested (no caught-stealing rows) |
| Crowds the plate → fastball in | 2 | Not tested |
| Out front on off-speed → stay soft | 2 | Not tested |
| Swing path (flat / lift) | 2 | Public data showed no measurable effect at V1.2 |
| Plus pitch vs opposite side (the extra credit) | 2 | Platoon itself is fitted; the extra credit is logic |
| Riding fastball up with two strikes | 1 at MLB / minors (shape × height tables); 2 elsewhere | |
| Setups: up then down, hard in / soft away, climb the ladder, work the edge then expand, no sinker after a changeup | 2 | Not tested one by one |
| Steal strike one with a breaking ball | **3** (post-hoc 0-0 check, Dec 2) | At 0-0 breaking balls get strikes clearly less often than the fastball, 2025 CI below 0 at MLB, AAA, A, HS (HS 50.9% vs 55.6%). Breaking balls are still called at 0-0 wherever their measured outcomes win. |
| Mashed (hard hit at a height) | 2 | Drew: evidence, small weight |
| First base open, weaker hitter on deck | 2 (a coach toggle, later release) | Sims first |
| V1.3's repetition penalty | 3 | Data says the opposite |
| Fouled straight back | 3 | Drew dropped it |
| Ground-ball credit with a runner on 3rd, < 2 outs | 3 | Data and Drew |
| "Pitch backward" as a general rule | 3 | Breaking balls land for strikes less often in those counts. The engine still uses breaking balls wherever their measured outcomes win, plus Drew's 3-0 rule. |
| Velocity today vs normal | on hold | Confounded in the fit (Drew: left out) |
