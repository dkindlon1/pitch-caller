# A3a pass rules: real coverage of A2's before/after ranges (written before any result is read)

Drew's ruling 7 (Dec 17, third set): a range labeled 80% must actually cover about 80% of the time; widen it until it
does, or label it with its measured coverage. Never print 80% on a range that covers 70%.

What is measured (`coverage_a2.mjs`): A2's per-version ranges (web/lib/dash_history.ts `rateR`, 80% Wilson) for strike %,
whiff % (over swings) and quality strike %, per hitter side, on at least 500 simulated pitchers (fixed seeds 3170000 +
i, committed in the script). Each pitcher has two versions cut by one mark. The truth for a pitch and hitter side is the
same simulated pitcher's long-run rate: the same simulator and settings run for 1,500 outings with a different seed.
A range covers when lo <= truth <= hi (percent, one decimal, as shown).

Bins by the range's own sample n: 10-24, 25-49, 50-99, 100-199, 200-399, 400+.

Rule:
- A metric's "80%" label stays when its measured coverage is between 77.0% and 83.0% in every bin that has at least 200
  ranges (77-83 is 80 plus or minus about two simulation standard errors at a few hundred ranges per bin).
- If any such bin is under 77.0%, the ranges are widened (a larger z for that metric) until every such bin is at least
  77.0%, and the result is measured again on a fresh seed set (3180000 + i). If a bin is over 83.0%, the label is
  changed to the measured coverage, rounded down to a whole 5 (for example "85% range"), rather than claiming 80.
- The numbers, the bins and the decision are reported as measured; this file is not changed after the run.
