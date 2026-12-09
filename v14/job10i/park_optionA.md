# V1.4 job 10i: option A (first build), option B (the fix) and option C (review 2's other reading)

Not judged by any pass rule. Run inputs: engine `app/engine_v14.js` sha256 af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d (engine_v14 job10i (contract rev 19)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 9c767e9e4a08d26d50db89a991f474d527685b6db01df38f8d9a4c13cc32bc4f; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit ad08495aadb24e6dbdb893dd512536fd7ae0717f (test file modified: false).

- **Option A** (the first build, in memory only here): a close call that starts no open setup stays in the draw only when
  it is better than the **best** close call that starts one.
- **Option B** (job 10i's engine as fixed): it stays when it is better than the **worst** close call that starts one; it
  leaves only when every such call is at least as good (a tie goes to the setup).
- **Option C** (review 2's other reading, in memory only): when any close call that starts nothing is better than a close
  call that starts one, the setup does not narrow the draw (all close calls are mixed); otherwise the draw is the setup calls.

## Job 10d's B4 grid (34,560 situations, same as b4grid.js)

| | Option A | Option B | Option C |
|---|---|---|---|
| Fastball chase-up calls (CU; today 1,090) | 216 | 212 | 182 |
| WHOLE (chase-up the whole pool, better Fastball strike left out; today 1,005) | 0 | 0 | 0 |
| LEFT (chase-up called, a better close call that starts nothing left out) | 21 | 0 | 0 |
| of them, the call left out is the Fastball strike | 1 | 0 | 0 |
| Calls changed from today (pitch, intent or spot) | 1468 (4.25%) | 1575 (4.56%) | 1607 (4.65%) |
| Pitch kind changed from today | 985 | 1065 | 1098 |

## The test file's generator (rngFrom(20261218), 16,891 calls)

| | Option A | Option B | Option C |
|---|---|---|---|
| Pitch or intent changed from today | 250 (1.48%) | 279 (1.65%) | 295 (1.75%) |
| Pitch kind changed from today | 155 | 173 | 185 |

## Read-through rows whose call differs from today under either option (seed 20261205)

| Row | Today | Option A | Option B | Option C |
|---|---|---|---|---|
| 27 | Fastball chase up | Fastball strike | Fastball strike | Fastball strike |
