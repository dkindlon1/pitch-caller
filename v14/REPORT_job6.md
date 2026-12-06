# V1.4 job 6: Drew's calls on checks 7 and 10, and the walk option

**Short answer: no, not every test passes. 19 of 20 pass; test 20 fails on one of its five parts.** Checks 7 and 10 (test
19) now pass. The walk option is in the engine and changes no call. Part 5 of test 20 fails: in 9 of the 16,902 random
situations the walk option shows up with **no reason**. In every one there are two outs and first base is open, and none
of the contract's four reasons fits (section 3). I did not hide the option and did not invent a fifth reason to make the
test pass. That needs Drew.

- **Did any call change?** No. All 30 read-through calls, and their close lists and draw chances, match job 5. Over test
  1's 20,000 random situations, call, draw, runner-up and values are exactly the same with the walk option code switched off.
  Tests 1–18 print exactly what they printed in job 5, apart from times.
- **Where does the walk option appear?** In the two last-inning spots Drew ruled on (bottom 7th, we are away, 3-0, nobody
  out: tie with a runner on third; up 1 with runners on second and third), and in 108 of the 16,902 random situations,
  33 of them decided games. In none of the original 30 read-through situations.
- **One thing I read differently from the prompt (section 3):** the bundle's expected runs by group do **not** give the
  order the contract writes out for "weaker hitter". I used the contract's written order. This changes only reason text.

## 1. Did every test pass? No: 19 of 20 (test 20, part 5, fails)

| Test | Result |
|---|---|
| 1–18 | Pass, same output as job 5 apart from times |
| 19 check 7: `inplay_adj` ≤ +0.010 runs for every kind and chase intent | **Passes.** Largest is fastball chase down, +0.0061 |
| 19 check 10: wherever a walk beats the best call, `walk_option` is shown with at least one reason | **Passes.** 3,420 states; the walk is ahead in 2 (list below), and both show the option with reasons |
| 20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0 → option, with the winning-run reason | Passes (better by 0.181 points) |
| 20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0 → option, with "Loads the bases" | Passes (better by 0.079 points) |
| 20.3 3rd inning, tie, nobody on, 0-0 → no option | Passes |
| 20.4 the option never changes call, draw or runner-up (20,000 random situations, against a test-only copy with the option off) | Passes: 16,902 legal situations compared, all identical (values too) |
| 20.5 every line names both win chances and at least one reason | **Fails:** 9 of 110 lines have no reason (section 3) |

**Check 10, the states where the walk beats the best call** (heart hitter up, heart on deck, first base open; 2 of 3,420):

| State | better_by (points) | Reasons |
|---|---|---|
| 3-0, 0 out, runner on 3rd, bottom 7th (we are away), tie | +0.181 | Sets up a double play / Winning (or tying) run is already on third |
| 3-0, 0 out, runners on 2nd and 3rd, bottom 7th (we are away), up 1 | +0.079 | Loads the bases / Sets up a double play / Winning (or tying) run is already on third |

Check 10 now compares the walk with the **best legal call** (the one the walk option uses), not the best strike call as
before, and covers the 12 last-inning states job 5 left out (3,420 states; job 5 checked 3,408).

### Run 1 (`v14/job6/test_run1.txt`)
```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (60 calls checked, alpha per call 1.67e-5, smallest p 1.87e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 220)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1393 strike calls, 0 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.031 ms, slowest 4.364 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.031 ms, slowest 4.364 ms)
ok   14 reason lines (1056 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
     3-1, 1 out, runner on 2nd, tie game, 7th (we home): call Changeup strike; L 0.2365; close: Fastball strike 25%, Slider strike 31%, Changeup strike 43%; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     3-1, 1 out, runner on 2nd, up 8, 2nd (we home): call Changeup strike; L 0.0239; close: Fastball strike 31%, Changeup strike 69%; "Fastball or Changeup: too close to call, mixing so he can't sit on one."
     1-2, 1 out, runner on 3rd, tie game, 7th: call Slider chase_down chase_down; L 0.2205; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
     1-2, 1 out, runner on 3rd, up 8, 2nd: call Slider chase_down chase_down; L 0.0220; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, bottom (9-hole) on deck: -0.49 points of winning chance (43.28% -> 43.77%)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, heart (4-hole) on deck: 1.88 points of winning chance (43.28% -> 41.39%)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
     19.1 3-2, bases loaded, 2 outs, tie, 7th, home: close: Curveball strike 100%; best Curveball strike
     19.2 3-2, bases loaded, 1 out, down 1, 6th: close: Curveball strike 100%; best Curveball strike
     19.3 3-2, 1st and 2nd, 2 outs, up 1, bottom 7th, away: close: Curveball strike 100%; best Curveball strike
     19.4 REPORT 3-2, bases empty, 2 outs, tie, 3rd: call Curveball chase_down; close: Fastball strike 17%, Curveball strike 40%, Curveball chase_down 12%, Changeup strike 31%
     19.5 0-2, bases empty, 1 out: close: Curveball strike 5%, Curveball chase_down 70%, Changeup chase_down 24%
     19.7 inplay_adj (runs): Fastball up -0.0068 down 0.0061 away -0.0064; Curveball up -0.0084 down 0.0032 away -0.0090; Slider up -0.0074 down 0.0031 away -0.0128; Change-Up up -0.0057 down 0.0005 away -0.0163; other up -0.0071 down 0.0040 away -0.0106
     19.8 3-1, FB 10 of 12, CB 2 of 6: best Fastball strike; close: Fastball strike 100%
     19.9 3-1, SL 8 of 9, FB 3 of 10: best Slider strike; close: Slider strike 100%
     19.10 3420 states; walk minus best call, largest: 1.810e-3 (3-0, 0 out, bases 001, inning 7 away, diff 0)
     19.10 the walk beats the best call in 2 state(s):
     19.10   3-0, 0 out, bases 001, inning 7 away, diff 0: better_by 0.181; reasons: Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter
     19.10   3-0, 0 out, bases 011, inning 7 away, diff 1: better_by 0.079; reasons: Loads the bases: a force at every base | Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter
     19.11 up 11 in the 7th, 1-1: decided true; L 1.747e-4; close: Fastball strike 91%, Curveball strike 9%; best Fastball strike
     19.12 up 2, bottom 7th, away, bases empty, 0-0: close: Fastball strike 100%; best Fastball strike
     19.12 REPORT 3-1, runner on 2nd, 1 out, tie, 7th, home: call Curveball strike; close: Fastball strike 22%, Curveball strike 45%, Changeup strike 32%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
     19.12 REPORT 3-1, runner on 2nd, 1 out, up 8, 2nd, home: call Curveball strike; close: Fastball strike 38%, Curveball strike 36%, Changeup strike 25%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 8, 2nd: the score and inning change the best pitch here."
     19.12 REPORT 2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck: call Curveball strike; close: Fastball strike 29%, Curveball strike 38%, Changeup strike 34%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
     19.12 REPORT 1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5: call Curveball chase_down; close: Curveball strike 20%, Curveball chase_down 80%; "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Curveball strike; better_by 0.181 points; "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Win chance 5.5% if walked vs 5.4% pitching to him."
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Curveball strike; better_by 0.079 points; "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Win chance 18.8% if walked vs 18.7% pitching to him."
     20.4 16902 situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in 108 (33 in decided games); reasons: Loads the bases 30; (no reason) 9; Brings up a weaker hitter 72; Sets up a double play 61; Winning (or tying) run is already on third 4
FAIL 20 the walk option: 9 of 110 walk-option lines lack both win chances or a reason, e.g. "Option: walk him. Win chance 54.5% if walked vs 54.4% pitching to him."
1 FAILED
```

### Run 2 (`v14/job6/test_run2.txt`)
```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (60 calls checked, alpha per call 1.67e-5, smallest p 1.87e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 220)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1393 strike calls, 0 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.031 ms, slowest 2.571 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.031 ms, slowest 2.571 ms)
ok   14 reason lines (1056 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
     3-1, 1 out, runner on 2nd, tie game, 7th (we home): call Changeup strike; L 0.2365; close: Fastball strike 25%, Slider strike 31%, Changeup strike 43%; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     3-1, 1 out, runner on 2nd, up 8, 2nd (we home): call Changeup strike; L 0.0239; close: Fastball strike 31%, Changeup strike 69%; "Fastball or Changeup: too close to call, mixing so he can't sit on one."
     1-2, 1 out, runner on 3rd, tie game, 7th: call Slider chase_down chase_down; L 0.2205; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
     1-2, 1 out, runner on 3rd, up 8, 2nd: call Slider chase_down chase_down; L 0.0220; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, bottom (9-hole) on deck: -0.49 points of winning chance (43.28% -> 43.77%)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, heart (4-hole) on deck: 1.88 points of winning chance (43.28% -> 41.39%)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
     19.1 3-2, bases loaded, 2 outs, tie, 7th, home: close: Curveball strike 100%; best Curveball strike
     19.2 3-2, bases loaded, 1 out, down 1, 6th: close: Curveball strike 100%; best Curveball strike
     19.3 3-2, 1st and 2nd, 2 outs, up 1, bottom 7th, away: close: Curveball strike 100%; best Curveball strike
     19.4 REPORT 3-2, bases empty, 2 outs, tie, 3rd: call Curveball chase_down; close: Fastball strike 17%, Curveball strike 40%, Curveball chase_down 12%, Changeup strike 31%
     19.5 0-2, bases empty, 1 out: close: Curveball strike 5%, Curveball chase_down 70%, Changeup chase_down 24%
     19.7 inplay_adj (runs): Fastball up -0.0068 down 0.0061 away -0.0064; Curveball up -0.0084 down 0.0032 away -0.0090; Slider up -0.0074 down 0.0031 away -0.0128; Change-Up up -0.0057 down 0.0005 away -0.0163; other up -0.0071 down 0.0040 away -0.0106
     19.8 3-1, FB 10 of 12, CB 2 of 6: best Fastball strike; close: Fastball strike 100%
     19.9 3-1, SL 8 of 9, FB 3 of 10: best Slider strike; close: Slider strike 100%
     19.10 3420 states; walk minus best call, largest: 1.810e-3 (3-0, 0 out, bases 001, inning 7 away, diff 0)
     19.10 the walk beats the best call in 2 state(s):
     19.10   3-0, 0 out, bases 001, inning 7 away, diff 0: better_by 0.181; reasons: Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter
     19.10   3-0, 0 out, bases 011, inning 7 away, diff 1: better_by 0.079; reasons: Loads the bases: a force at every base | Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter
     19.11 up 11 in the 7th, 1-1: decided true; L 1.747e-4; close: Fastball strike 91%, Curveball strike 9%; best Fastball strike
     19.12 up 2, bottom 7th, away, bases empty, 0-0: close: Fastball strike 100%; best Fastball strike
     19.12 REPORT 3-1, runner on 2nd, 1 out, tie, 7th, home: call Curveball strike; close: Fastball strike 22%, Curveball strike 45%, Changeup strike 32%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
     19.12 REPORT 3-1, runner on 2nd, 1 out, up 8, 2nd, home: call Curveball strike; close: Fastball strike 38%, Curveball strike 36%, Changeup strike 25%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 8, 2nd: the score and inning change the best pitch here."
     19.12 REPORT 2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck: call Curveball strike; close: Fastball strike 29%, Curveball strike 38%, Changeup strike 34%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
     19.12 REPORT 1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5: call Curveball chase_down; close: Curveball strike 20%, Curveball chase_down 80%; "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Curveball strike; better_by 0.181 points; "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Win chance 5.5% if walked vs 5.4% pitching to him."
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Curveball strike; better_by 0.079 points; "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Win chance 18.8% if walked vs 18.7% pitching to him."
     20.4 16902 situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in 108 (33 in decided games); reasons: Loads the bases 30; (no reason) 9; Brings up a weaker hitter 72; Sets up a double play 61; Winning (or tying) run is already on third 4
FAIL 20 the walk option: 9 of 110 walk-option lines lack both win chances or a reason, e.g. "Option: walk him. Win chance 54.5% if walked vs 54.4% pitching to him."
1 FAILED
```
The two runs differ only in test 13's measured times (slowest call 4.364 ms against 2.571 ms). Every other line is the same.

## 2. Where the walk option appears, and what the coach sees

The engine works out what putting the hitter on is worth: forced runners move up, then the situation with the on-deck
hitter up. If that is at least the best call's value minus the close margin (0.010 runs at this moment), the result
carries `walk_option`. The call stays the same. The coach sees, for example (read-through #32, test 20.2):

> Call: **Curveball, strike**.
> **Option: walk him.** Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on
> third: the walk's runner doesn't matter. Win chance 18.8% if walked vs 18.7% pitching to him.

And for read-through #31 (test 20.1, tie, runner on third): "Option: walk him. Sets up a double play. Winning (or tying)
run is already on third: the walk's runner doesn't matter. Win chance 5.5% if walked vs 5.4% pitching to him."

**In the 20,000 random situations** the option appears 108 times, 33 of them in decided games. Reasons given: "Brings up
a weaker hitter" 72, "Sets up a double play" 61, "Loads the bases" 30, "Winning (or tying) run is already on third" 4, no
reason 9. **In the read-through** it appears only in the two added spots (#31 and #32). None of the original 30 shows it.
The full page is `v14/READTHROUGH_job6.md`.

## 3. What did not work, and what Drew needs to decide

**(a) The 9 walk options with no reason (test 20.5 fails).** All have two outs and first base open. "Sets up a double
play" needs fewer than two outs; the walk does not fill the bases; the on-deck hitter is in the same group; it is not the
last-inning winning-run case.

| Count | Outs | Bases | Inning | Score | Hitter / on deck | Decided | Coach | better_by |
|---|---|---|---|---|---|---|---|---|
| 3-0 | 2 | 2nd | 9th, we home | tie | bottom / bottom | no | | +0.097 pts |
| 3-0 | 2 | 2nd | 7th, we away | up 4 | bottom / bottom | no | | +0.012 pts |
| 2-0 | 2 | 2nd | 9th, we home | tie | bottom / bottom | no | spot down | −0.043 pts |
| 3-0 | 2 | empty | 5th, we away | up 8 | bottom / bottom | yes | pitch-around, spot chase away | −0.006 runs |
| 3-0 | 2 | 3rd | 2nd, we away | up 12 | bottom / bottom | yes | | +0.017 runs |
| 2-0 | 2 | 3rd | 4th, we home | down 4 | bottom / bottom | no | | +0.064 pts |
| 1-0 | 2 | 2nd | 8th, we home | down 2 | bottom / bottom | no | spot chase away | +0.046 pts |
| 3-0 | 2 | 2nd | 7th, we home | tie | bottom / bottom | no | | −0.018 pts |
| 3-1 | 2 | 2nd | 9th, we away | tie | top / top | no | | −0.259 pts |

A coach would give reasons here, for example "Two outs, first base open: a force at more bases", or "Behind 3-0: he's on
base most of the time anyway". Neither is among the contract's four reasons. Options for Drew:
- add a fifth reason (contract 4.4a change), for example the force one, which covers all 9;
- show the option only when a reason applies (a new condition on the option, which only Drew can add);
- accept a line with only the two win chances, and change test 20.5.

Three of the nine have a coach spot, so the best call is limited to that spot and the walk compares well. One of those three
is also a pitch-around, at 3-0 with two outs and nobody on, in a decided game.

**(b) "Weaker hitter": the bundle's order is not the contract's.** The prompt says the order is the bundle's expected runs
for each group (`Dpa[0|000|group]` means), and that this gives the contract's order heart > top > bottom > any. It doesn't:

| Group coming up | `Dpa` 0 out, bases empty | `D` at 0-0 | `Dinplay` |
|---|---|---|---|
| top | 0.813 | 0.811 | 0.778 |
| any | 0.729 | 0.727 | 0.706 |
| bottom | 0.717 | 0.716 | 0.699 |
| heart | 0.650 | 0.648 | 0.633 |

These numbers are the rest of the half-inning, so they mostly measure **who bats after** the group: the heart is followed by
the bottom of the order, and the top by the heart. That is the same reason contract revision 8 stopped using runs-based
power groups. Using them would mean a 4-hole hitter with the 7-hole on deck does **not** bring up a weaker hitter, which
is wrong baseball. So the engine uses the order contract 4.4a writes out (heart > top > bottom > any), as a stated order
with no new number. With the `Dpa` order instead, 45 of the 108 random walk options would change whether they show this
reason, and none of the 9 with no reason would gain one. Drew: confirm the written order. Also note that "any" is lowest,
so an unknown on-deck hitter counts as weaker than any known hitter.

## 4. Fixes I made, and what I could not check

**Fixes I made:**
1. **Weaker-hitter order:** the contract's written order, not the `Dpa` means (3b).
2. **This hitter's group for "weaker hitter":** his lineup group moved by his power grade (`value`). That is built the same
   way as the on-deck hitter's group, so the two are compared like for like.
3. **`better_by` in a decided game:** the ranking there is in runs, so `better_by` is runs saved by walking (best call's
   expected runs minus the walk's). Negative still means "slightly worse but close". In other games it is winning-chance
   points (1 point = 0.01), as the contract says. The line always gives both win chances; in a decided game the best call's
   win chance is worked out separately.
4. **"At least the best value minus the margin"** is read as inclusive (≤ margin). The close list stays strict (< margin), as before.
5. **"The walk fills the bases"** = the bases are full after the walk and were not full before (with the bases already
   loaded, the walk forces in a run and does not "load" them).
6. **"Winning or tying run on third":** the runner on third scores first, so he is the winning run when tied and the
   tying run when we lead by 1. The facts "last inning or later" and "we pitch the bottom" come from `win_context`,
   which already reads the inning and home/away. Test 17's code search (score and inning read only in the input checks,
   the win formula and the reason text) is unchanged and passes.
7. **Bench page rebuilt** (`app/engine_v14_bench.html`), because test 13 checks that it inlines the current engine. Same bundle.
8. **Test 19 check 10** now uses `call_v14`'s best legal call, because that is what the walk option compares against.
9. **My own slip:** a shell heredoc stripped the escape in "walk's runner" on the first edit, and the engine would not load.
   I fixed it before any test ran or anything was committed.

**Not checked:** the reason wordings and the line are the contract's examples, not wordings Drew has seen on a screen.
`better_by` units in decided games are my reading (fix 3). Nothing was run on an iPad in this job. No data was loaded, the
bundle (`1c1d1a16…`) was not rebuilt, and nothing touched production, main or tags.

## Files
- `docs/SPEC_v14_frozen_standard_2026-12-02.md` (revision 13), `docs/SPEC_v14_output_contract.md` (revision 11): commit
  "docs: V1.4 spec rev 13, contract rev 11"
- `app/engine_v14.js`: `walk_option` (contract 4.4a); code version "engine_v14 job6 (contract rev 11)"
- `app/engine_v14_test.js`: test 19 checks 7 and 10; new test 20
- `app/engine_v14_bench.html`: rebuilt
- `v14/job6/readthrough.js` → `v14/READTHROUGH_job6.md`; `v14/job6/test_run1.txt`, `test_run2.txt`
