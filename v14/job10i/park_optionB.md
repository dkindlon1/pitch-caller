# V1.4 job 10i: park information, option A (as built) against option B

Not a measurement any pass rule judges. Run inputs: engine `app/engine_v14.js` sha256 a5d44dfece30befb6f6df888ca19d39e7d5f667e8bcd59b39f77fe25aa160025 (engine_v14 job10i (contract rev 19)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 4c02cc9eef2c8e5dc1c72bebcd6acfb662281063a6d4bc92f59c12f6662a0468; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 0970ca3b5757a32aa5fe3614a131cf278269fd12 (test file modified: true).

- **Option A** (job 10i as built, the prompt's reading): a close call that starts no open setup stays in the draw only when it
  is better than the **best** close call that starts one.
- **Option B** (one word changed, in memory only): it stays when it is better than the **worst** close call that starts one;
  it leaves only when every such call is at least as good (a tie goes to the setup).

## Job 10d's B4 grid (34,560 situations, same as b4grid.js)

| | Option A | Option B |
|---|---|---|
| Fastball chase-up calls (CU; today 1,090) | 216 | 212 |
| WHOLE (chase-up the whole pool, better Fastball strike left out; today 1,005) | 0 | 0 |
| LEFT (chase-up called, a better close call that starts nothing left out) | 21 | 0 |
| of them, the call left out is the Fastball strike | 1 | 0 |
| Calls changed from today (pitch, intent or spot) | 1468 (4.25%) | 1575 (4.56%) |
| Pitch kind changed from today | 985 | 1065 |

## The test file's generator (rngFrom(20261218), 16,891 calls)

| | Option A | Option B |
|---|---|---|
| Pitch or intent changed from today | 250 (1.48%) | 279 (1.65%) |
| Pitch kind changed from today | 155 | 173 |

## Read-through rows whose call differs from today under either option (seed 20261205)

| Row | Today | Option A | Option B |
|---|---|---|---|
| 27 | Fastball chase up | Fastball strike | Fastball strike |
