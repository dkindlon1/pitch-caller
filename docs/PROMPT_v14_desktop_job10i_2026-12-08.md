# V1.4 job 10i (round 3, job C2): starting a setup never overrides a better pitch

Written by the loop manager on Dec 8, 2026, from Drew's ruling 1 of Dec 8 (`v14/loop/RULINGS.md`, last section). One
change: group 3 of the pool (contract 4.2 step 4, `app/engine_v14.js:1174`), plus the reason line, the tests that mirror
the pool, the contract and the measurements. Nothing else changes.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first; every line holds. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), end each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags, production, Supabase, `app/engine.js` or the bundle. HS 2022-2023 only (this job reads no HS data at all).
- START = the commit you start from (`git rev-parse HEAD`; expected the loop commit after `c40d644a`). Save START's engine
  as the OLD engine outside the repo: `git show START:app/engine_v14.js > "$PITCHIQ_DATA/fits/v14/job10i/engine_old.js"`.
  The bundle (`app/engine_v14_bundle.json`, own hash `74ae6669...`) is the same on both sides.
- Heavy runs (games, grids) in parallel over cores minus 2 (machine has 24) with the existing memory guard
  (`v14/job10e/games.js` MEM_GUARD_BYTES) and fixed seeds, so the output equals a serial run; show one serial-vs-parallel
  equality check.
- Plain words in the report. Answer first. No internal shorthand in the answer section.
- If your tool refuses to write a file, return its full text in your final message, say which file it is, and the loop
  manager will save it.

## 1. Drew's ruling (copy exactly into the contract and the report)

> 1. C2, the filter question: starting a setup never overrides a better pitch. When pitches are too close to tell apart,
> the engine should start the setup, and the call gets the setup label. Finishing a setup is unchanged. Use the engine's
> existing "too close to tell apart" test; don't add a new cutoff to define "close". This also settles B4: a fastball
> chase-up should never be called over a better fastball strike just to start a setup.

## 2. The change, exactly (the loop's reading of the ruling; FLAGGED for Drew because it changes calls)

**Words.** "Too close to tell apart" is the engine's close list (contract 4.2 step 2: `best - value < 0.010 x L`;
in a decided game 0.010 runs, lower is better). It is not changed and no number is added. "Better" is the comparison the
engine already uses for best (4.2 step 1): higher value (decided game: lower expected runs).

**Group 3, today:** when any close call starts a setup not used against him, the draw is made among those calls only.

**Group 3, after this job:** when any close call starts a setup not used against him (a *starter*), take the best-valued
starter S. The draw is made among the close calls minus every close call that starts no open setup and is not better
than S. So:
- a close call that is better than every starter stays in the draw ("starting a setup never overrides a better pitch");
  in B4's pattern the better fastball strike stays in, and the fastball chase-up is drawn only by its own weight;
- every starter stays in, and so does nothing worse than S that starts nothing ("too close to tell apart: start the
  setup"); a tie between S and a call that starts nothing goes to S;
- when the best close call is itself a starter, the pool is the starters, exactly as today.
Groups 1 (finishes) and 2 (back to the missed pitch, with the brake) are unchanged and still come first. Weights, fixed
order, the draw, spots, `draw.among` (still `'starts'` whenever group 3 applies), `draw.close` and the label rules (6.1a)
are unchanged: a picked call that starts a setup still gets the start sentence unless a door, a finish or the missed group
comes first.

**Code.** Replace `app/engine_v14.js` line 1174
`else if (sta.length) { among = 'starts'; pool = sta; }`
with a block that does exactly the above, using the existing `gap(j)` (defined at :1152 for both kinds of game), e.g.

```js
  else if (sta.length) {
    // rev 19 (Drew, Dec 8, ruling 1): starting a setup never overrides a better pitch. A close call that starts no open
    // setup leaves the draw only when a close call that starts one is at least as good (a tie goes to the setup).
    var topSta = sta[0];
    sta.forEach(function (c) { if (gap(c.j) < gap(topSta.j)) topSta = c; });
    among = 'starts';
    pool = close.filter(function (c) { return sta.indexOf(c) >= 0 || gap(c.j) < gap(topSta.j); });
  }
```

`CODE_VERSION` becomes `'engine_v14 job10i (contract rev 19)'`; update the header comment's revision number.

**Reason line** (`reason_line`, :1123-1129). Today group 3 says "Mixing only among the close calls that start a setup."
(pool > 1) or "Of the close calls, this one starts a setup." (pool = 1). After the change the pool can hold a better call
that starts nothing, where the first sentence would be untrue. Keep both sentences when every pool call starts an open
setup. When the pool holds a call that starts no open setup, say instead:
"Mixing among the close calls that start a setup and the ones better than them." (A pool of one is always the starter S
alone, so the second sentence stays true.) Pass whatever the reason line needs through the existing `r` object. This is a
wording choice by the loop (no call changes); list it under "Decided by the loop".

## 3. Contract (revision 19)

`docs/SPEC_v14_output_contract.md`: status line to revision 19 (Dec 8); 4.2 step 4, "The pool", item (3) rewritten to
section 2's rule with Drew's ruling quoted; the reason-line sentence where 6.x lists the drawn sentences; one change-log
line ("Dec 8 (revision 19, Drew, Dec 8: ruling 1)"). Say plainly that the close test and every number are unchanged.

## 4. Tests (`app/engine_v14_test.js`)

Existing tests change only where this change requires it; list each change with its reason in the report. Known places:
the `drawPool` helper (:167-176) mirrors the pool and must follow the new group 3; tests 28, 34, 38 count groups; test
45 needs a group-3 case whose pool is one call (still possible). `v14/job10e/lib.js` `poolOf` (used by the read-through
pages) mirrors the pool too: update it the same way (decided games: read `why.game.decided`), and check it against the
engine's own pool on every read-through row and on at least 20,000 random situations.

New tests, numbered from 62 (53-61 are in `v14/job10f/test_pool.py`):
- 62: B4 fixed cases: a fastball + slider arsenal and a fastball + curveball arsenal with no changeup, counts where
  setup 1 can start, where the fastball chase-up starts setup 1 and a better fastball strike is close: the fastball strike
  is in the pool; and over job 10d's grid states (or a seeded sample of them) no call is a fastball chase-up while a
  better-valued close call that starts nothing was left out of the pool.
- 63: when the best close call starts an open setup, the pool is exactly the starters (as before); a tie between the best
  starter and a non-starter goes to the starter (build the tie with a test bundle or two identical pitches).
- 64: 20,000 random situations (the test file's own generator): the pool equals an independent recomputation of
  section 2's rule from `draw.close`, values and `draw.used`; every close call better than the best starter is in it;
  hard rules hold; the same inputs give the same result.
- 65: groups 1 and 2 are unchanged: on random situations where a close call finishes an open setup or the missed group
  applies, and where no close call starts an open setup, the new engine's result equals START's engine (loaded from
  `git show START:app/engine_v14.js`) once `code_version` is taken out.
- 66: the reason line: every group-3 result whose pool holds a non-starter has the new sentence; every other group-3
  result keeps its old sentence; the label (6.1a) of each such call is the one the old rules give for that call.
Break the change on purpose at least four ways (e.g. pool = starters again; drop the better calls; ties to the
non-starter; new sentence never shown) and show each breakage fails at least one test; keep the list in the report.

## 5. Pass rules (commit before any number they judge is read)

Write `v14/job10i/PASS_RULES.md` and commit it (with this job's scripts if you like) before running any measurement. At
least: guard 0 failures and engine tests ALL PASSED on the final commit; tests 19 and 20 text unchanged; the hard rules
hold on every measured call (no chase at 3-0/3-1; at 2-0, 3-0, 3-1 intent strike, no spot); B4: zero fastball chase-up
calls with a better close call that starts nothing left out (job 10d's grid, `v14/job10e2/b4grid.js` method); every
changed call in the same-state comparisons is a group-3 call (finishes and missed calls never change); the read-through's
old side equals job 10f's page (`v14/job10f/readthrough.json`); `poolOf` equals the engine's pool everywhere checked; the
bundle hash is unchanged. If a pass rule fails, stop and report (PARK); never change a pass rule after commit.

## 6. Measurements (old engine = START's; new = this job's; same bundle)

All outputs under `v14/job10i/`, part files under `$PITCHIQ_DATA/fits/v14/job10i/`. Headers name the engine and bundle
hashes and the script commit.
1. **Read-through**, job 10e's 42 states, as `v14/job10f/compare.js` / `v14/job10g/compare.js` build them (seed
   20261205, each row's own coach choices), old engine against new → `v14/job10i/readthrough.json` and
   `v14/READTHROUGH_job10i.md`. List every row whose call changed: old call, new call, old and new reason line, and why.
   Also every row where only the label, spot, close list or draw chances changed.
2. **Calls that change in whole games**, plain and real 2022-23 game situations (World P / World R), with job 10e's
   games (`v14/job10e/games.js`: same games, seeds, shells). The clean way with the existing scripts: run them on the OLD
   engine file with a new variant `c2` in `v14/job10e/lib.js` VARIANTS whose replacement text is exactly the new code
   (group 3 and reason line), paired on the `on` path the way `startlabel` is; and prove the variant is the new engine
   (every call of the new engine file equals the `c2` variant's on the same states; exact compare outside
   `code_version`). Report: share of calls whose pitch or intent differs from today (same state, same seed), plain and
   real; share whose pitch kind differs; the same two numbers between `c2` and version (c) `startlabel` (information for
   Drew: how far this reading is from "starts only label"); fastball share; the fastball chase-up's share of calls; how
   often group 3 decides and how often its pool keeps a better non-starter.
3. **3-0 / 3-1**: as `v14/job10g/threeball.js` (the test file's generator, `rngFrom(20261207)`, 2,000 situations at
   3-0 and 2,000 at 3-1, own seeds, no coach choices), old engine against new: calls changed of 2,000 at each count, and
   the hard rules on all calls. (Group 3 cannot apply at 3-0 or 3-1 under contract 4.2 step 4 (a); expect 0 changed and
   say so if it is 0.)
4. **B4 grid**: `v14/job10e2/b4grid.js`'s grid (job 10d's) on the new engine: chase-ups called, whole-pool chase-ups,
   chase-ups called while a better close non-starter was left out (must be 0), calls changed from today.

## 7. Report `v14/REPORT_job10i.md`

Answer first, in plain words: what changed in the engine; how many calls change (plain / real); 3-0 and 3-1 changed of
2,000 each and the hard rules; B4; every read-through row whose call changed (old vs new, reason line). Then: pass rules
and results; tests changed and added, with reasons; breakages; the guard and `node app/engine_v14_test.js` output pasted
from the final commit (actual output, run fresh); files changed; "Decided by the loop" (each item: what was open, what was
chosen, why closest to existing code and contract, file and line, and **Flagged** if it changes calls). The reading in
section 2 is item 1 and is Flagged.

Return: commit ids, the answer section, and anything you could not do.

## Addendum after the first build (loop manager, Dec 8) - section 2's comparison corrected to option B

The first build (commits 0970ca3b, 95d45231, c378d80f) did section 2 exactly and failed pass rule 5: comparing with the
**best** starter S let a weaker starter stay in the draw while a better non-starter was left out (21 of 69,120 grid
situations, one of them the fastball strike itself, against ruling 1's own B4 sentence). The loop's reading was wrong,
not the rule. Corrected reading (option B): a close call that starts no open setup leaves the draw only when **every**
close call that starts an open setup is at least as good as it, i.e. compare with the **worst-valued** starter. A tie
with the worst starter still goes to the setup. So no starter is ever drawn while a better close call was left out, and a
call that is no better than any setup call gives way to the setup. Consequence: when the best close call is a starter,
the pool is no longer always the starters only (a non-starter better than a weaker starter stays in); section 2's third
bullet and test 63's first half change to follow. Pass rules are not changed; pass rule 5 must now hold. Flagged for
Drew under "Decided by the loop", with option A's numbers beside B's.
