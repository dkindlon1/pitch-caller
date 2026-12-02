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
