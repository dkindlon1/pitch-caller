# A3b definitions: one call's chances as the projection uses them (for the independent recompute)

Written for `recompute_chances.py`, which reads only `app/engine_v14_bundle.json` (the web's copy is byte-identical) and
`out/a3b_chances_in.json`. Six outcomes, in this order: ball, hit by pitch, called strike, whiff, foul, in play.

A situation: a pitch (`kind` FB/SI/FC/SL/CB/CH, `shape` or null, `strike_grade` and `confidence_grade` or null), a count
`cnt` ("b-s"), the hitter's side against him `side` ("same"/"opp"), an intent (`strike`, `chase_up`, `chase_down`,
`chase_away`), his history summary by family (or none), the previous pitch of this at-bat (or none), and a lever
(none, `ball_mult`, `whiff_mult`). The projection sets the hitter to the average group, no hitter history, no today's
record, no missed-before, no late-on-the-fastball, and never a pitch two back.

1. Family t: FB, SI, FC are "Fastball"; SL "Slider"; CB "Curveball"; CH "Change-Up".
2. Start ratios r = [1,1,1,1,1,1]. With a strike grade s: r[ball] = exp(-g_ball[t] * (s - center)). With a confidence
   grade c: r[whiff] = exp(g_miss[t] * (c - center)). (`grades.center`, `grades.g_ball`, `grades.g_miss`.)
3. Pull toward his record: with his family summary h (n > 0, O and E six numbers each), for each outcome o:
   r[o] = r[o] + n / (n + k[o]) * (O[o] / E[o] - r[o]) (`k`). Without one, r stays.
4. The lever: r[ball] times `ball_mult` and r[whiff] times `whiff_mult` when given (after step 3).
5. Hitter ratios: average group "any": q = [eye[0], eye[1], contact[2], contact[3], contact[4], contact[5]] with eye and
   contact both `groups.ratio.any`. No hitter history, so no pull.
6. p[o] = base[cnt][t][o] * r[o] * q[o], then divided by its sum.
7. Today, missed and late are all zero: the ball and whiff chances go through logit and back with a shift of 0, with
   the ball or whiff chance first clipped to [1e-12, 1 - 1e-9]; then divided by the sum again. (A shift of zero changes
   a chance only when it is outside the clip range.)
8. Intent: for a chase, each p[o] times `chase[t][intent][count_groups[cnt]][o]`, then divided by the sum.
9. Terms: every setup term in `setups` that applies, and every profile term in `profiles` that applies, multiply p[o] by
   their `ratio[o]`; if any applied, divide by the sum.
   - A setup term applies when there is a previous pitch whose kind is in `setup.kinds` (or the list is null); it is not
     a two-pitch setup (`setup.pitches` = 2 needs a pitch two back, which the projection never has); its `area` holds
     (up: the previous intent was chase_up, since a projection's previous spot is always null; in: never; zone_up: never;
     no area: always); `setup.strikes` and `setup.count` (when not null) match the previous pitch's count; `setup.result`
     (when not null) is the previous result; the pitch's kind is in `payoff.kinds` (or null); `payoff.intent` and
     `payoff.count` (when not null) equal this intent and count; the term's `side` is "any" or this side. A "bonus" term
     also needs this pitch to have a shape and one of its `pairs` with setup null or "<previous kind> <previous shape>",
     payoff "<kind> <shape>", and side "any" or this side.
   - A profile term applies when its kind is this kind, its tag is this shape (and the shape is not null), and either it
     is "platoon" and its side is this side, or "chase" and its intent is this intent.
