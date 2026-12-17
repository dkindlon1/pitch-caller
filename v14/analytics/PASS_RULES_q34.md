# A0 questions 3 and 4: rules written before the results are read (loop hard limit 3)

Committed while `q34_planted.js` (500 pitchers, 200 resamples) was still running; the only output read before this was a
4-pitcher, 10-resample trial line that checked the file format. These rules are not changed after the results are read.

All on runs per 7 innings (the plan's default score for the biggest lever), with K% and BB% reported beside it.

1. **Honest range.** At a pitch count, a projection's 80% range is honest if it holds the true change for **70% to 90%**
   of the simulated pitchers (aim 80%; the band allows for simulation noise and the chain's known approximations).
   Below 70% the range is too narrow: it would look surer than it is.
2. **Useful range.** At a pitch count, a forecast lever is useful if (a) its range is honest (rule 1), (b) the median
   width of its 80% range is no more than **twice the median size of the true change**, and (c) the estimate's sign is
   wrong for **at most 10%** of pitchers.
3. **Recommendation.** The smallest of 25, 50, 100, 200, 400 pitches where rule 2 holds for that lever. Below it the
   dashboard shows the pitch count and "not enough yet" instead of the lever. If no count passes, the lever is shown
   at no count, and the report says so.
4. **Nothing planted.** A measured before/after change passes if a **"clear" gain** (95% range below zero runs) shows
   for at most **5%** of pitchers with nothing planted, at every pitch count. "Early sign" rates are reported, not judged.
5. **Planted change, measured before/after.** Reported, not judged: how often the range holds the true change, and how
   often the change is labeled "early sign" or "clear".

## Added after the first run was read: a second lever method, judged by the same rules (unchanged)

First run (`out/q34_raw.jsonl`, `out/q34_summary.txt`): the projection changed the **grade** the engine starts from.
Because the engine then pulls toward his own pitches, a grade change counts for less the more pitches he has, and the
forecast shrank as data grew. Second method, written here before it is run: the lever is the engine's one-grade step,
`exp(-g_ball[kind])` on his ball chance or `exp(g_miss[kind])` on his whiff chance, applied **after** the pull toward
his pitches (`ball_mult` / `whiff_mult` in `tables.js`). Same simulated pitchers, the same "before" pitches, the same
truth, 200 resamples; forecasts only (`q34_planted.js ... ratio` → `out/q34_ratio_raw.jsonl`). Rules 1 to 3 above apply
to it as written.
