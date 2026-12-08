> Note from the loop manager: the builder's tool refused to write this file, so the builder returned its full text
> and the loop manager saved it here verbatim (only this note added). Outputs commit `5edfc3ca`.

# V1.4 job 10e2 ("step 5 / job C2"): job 10e's measures on the final engine and bundle, three versions side by side

- START `ec2e576579e07569b7102992df0e21d1676913a5`; pass rules `4784a313`; SCRIPTS `2e0fbcad3ebd1a74bb25e4890151111fab6acddf` (every output header names it); outputs `5edfc3ca`.
- Engine `app/engine_v14.js` sha256 `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3`, `CODE_VERSION` "engine_v14 job10g (contract rev 18)"; bundle own hash `74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266`.
- Measuring only: the engine, bundle, contract and tests are unchanged (hashes in section 7).
- This is job 10d's engine with piece 6 (contract revision 18) on job 10c part 2's refit bundle with `p6_whiff` and job 10f's tag pooling.

## 1. The answer

1. All pass rules 1-10 hold (section 7). Check 6 prints FAIL as the prompt said it would (job 9c's old numbers); it is reported, not required.
2. In the same state with the same seed, (b) filter off changes 13.9% / 18.5% of calls (World P / World R); (c) starts only label changes 7.0% / 9.3%. Every call (c) changes is a call the starts group had narrowed; (c) changes no call that finishes a setup or goes back to a missed pitch.
3. How guessable he is (Drew's scout, count and last pitch): (a) 79.1% / 72.9%, (b) 79.9% / 75.3%, (c) 76.4% / 69.9%. First pitch of an at-bat: (a) 82.5% / 79.2%, (b) 72.2% / 65.6%, (c) 71.8% / 65.1%.
4. Pool is one kind, all calls: (a) 85.4% / 81.8%, (b) 65.0% / 59.3%, (c) 71.2% / 66.8%. Fastball share: (a) 57.3% / 50.0%, (b) 54.5% / 47.5%, (c) 52.7% / 45.3%.
5. B4 (job 10d's grid, 8 counts where setups can start): fastball chase-up as the whole pool with a better fastball strike left out, FB+SL 484 / 0 / 0 and FB+CB 521 / 0 / 0 for (a) / (b) / (c). For these two arsenals (b) and (c) give the same calls.
6. Fastball then changeup right after a fastball swing-and-miss or foul (all = used or not): (a) 4,179 / 4,261, (b) 1,494 / 1,485, (c) 3,886 / 3,755. After a fastball swing-and-miss alone: (a) 1,168 / 1,106, (b) 82 / 75, (c) 1,039 / 921. There the missed group would mostly have called a fastball again.
7. Read-through: (b) changes 9 rows (15, 20, 27, 31, 33, 34, 35, 40, 41); (c) changes 1 row (27). All proposed.
8. 3-0 / 3-1: the hard rules hold under all three versions. (c) changes no generated 3-0 or 3-1 call; (b) changes 14 at 3-0 and 8 at 3-1 (of 2,000 each).
9. The step ends with the planned PARK: the filter question for Drew (section 2). The builder does not choose.

Core rows of `v14/job10e2/three_columns.md` (World P / World R):

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Scout (count and last pitch), all pitches | 79.1% / 72.9% | 79.9% / 75.3% | 76.4% / 69.9% |
| Learner in the game | 77.0% / 69.0% | 76.4% / 70.1% | 74.0% / 65.6% |
| Scout, first pitch of an at-bat | 82.5% / 79.2% | 72.2% / 65.6% | 71.8% / 65.1% |
| Scout, pitch 2 on | 77.9% / 70.7% | 82.6% / 78.8% | 78.0% / 71.6% |
| Count-only scout, pitch 2 on | 74.7% / 67.7% | 75.7% / 71.1% | 74.3% / 68.5% |
| All calls: pool is one kind | 85.4% / 81.8% | 65.0% / 59.3% | 71.2% / 66.8% |
| 3-2: pool is one kind | 90.5% / 86.5% | 80.7% / 78.8% | 86.6% / 83.1% |
| Fastball share | 57.3% / 50.0% | 54.5% / 47.5% | 52.7% / 45.3% |
| Same state, same seed: different pitch or intent from (a) | — | 13.9% / 18.5% | 7.0% / 9.3% |
| Same state, same seed: different kind from (a) | — | 12.9% / 16.5% | 6.2% / 7.6% |
| Calls finishing fastball-then-changeup, open / used / all | 9,372 / 4,284 / 13,656 ; 10,969 / 5,551 / 16,520 | 4,339 / 1,494 / 5,833 ; 4,764 / 1,745 / 6,509 | 8,456 / 3,479 / 11,935 ; 9,738 / 4,208 / 13,946 |
| … right after a fastball-kind whiff or foul, all | 4,179 / 4,261 | 1,494 / 1,485 | 3,886 / 3,755 |
| B4 FB+SL, 8 counts: CU / WHOLE / OPEN (off-speed) | 510 / 484 / 2,664 (1,811) | 81 / 0 / 3,857 (2,310) | 81 / 0 / 3,857 (2,310) |
| B4 FB+CB, 8 counts: CU / WHOLE / OPEN (off-speed) | 558 / 521 / 2,269 (1,508) | 82 / 0 / 3,321 (1,957) | 82 / 0 / 3,321 (1,957) |
| Read-through rows that change from (a) | — | 9 | 1 |

## 2. The filter question for Drew (PARK)

**Question.** Which should setups do in the draw among close calls: (a) keep the filter as it is (finishing a setup, then going back to a missed pitch, then starting a setup narrow the draw), (b) turn it off (only going back to a missed pitch narrows the draw), or (c) let finishing a setup and the missed pitch narrow the draw while starting a setup only labels the call?

**Options and what each changes in the calls** (World P / World R; `v14/job10e2/three_columns.md`):

- **(a) Keep the filter.** This is ruling C1 as it stands and changes nothing now. Scout 79.1% / 72.9%; learner 77.0% / 69.0%; first pitch 82.5% / 79.2%; pitch 2 on 77.9% / 70.7%; fastball share 57.3% / 50.0%; 3-2 pool one kind 90.5% / 86.5%. B4 stays as it is: FB+SL 510 chase-ups, 484 of them the whole pool with a better fastball strike left out, 2,664 open draws (1,811 off-speed called); FB+CB 558 / 521 / 2,269 (1,508). Fastball-then-changeup calls: all 13,656 / 16,520, of them 4,179 / 4,261 right after a fastball-kind whiff or foul.
- **(b) Turn the filter off.** Calls that differ from (a) in the same state: 13.9% / 18.5% (kind 12.9% / 16.5%). Scout 79.9% / 75.3%; learner 76.4% / 70.1%; first pitch 72.2% / 65.6%; pitch 2 on 82.6% / 78.8%; fastball share 54.5% / 47.5%; 3-2 pool one kind 80.7% / 78.8%. B4: FB+SL 81 chase-ups, 0 whole-pool cases, 3,857 open draws (2,310 off-speed); FB+CB 82 / 0 / 3,321 (1,957); calls changed from (a) 827 (FB+SL) and 767 (FB+CB). Fastball-then-changeup: all 5,833 / 6,509, of them 1,494 / 1,485 right after a fastball-kind whiff or foul (82 / 75 after a whiff). Read-through: 9 rows change (15, 20, 27, 31, 33, 34, 35, 40, 41), including the three setup rows 33-35 and the door row 41. 3-0 / 3-1: 14 and 8 of 2,000 generated calls change (mostly a changeup strike that finished setup 3 becomes another pitch, a strike).
- **(c) Starts only label.** Calls that differ from (a) in the same state: 7.0% / 9.3% (kind 6.2% / 7.6%), all of them calls the starts group had narrowed. Scout 76.4% / 69.9%; learner 74.0% / 65.6%; first pitch 71.8% / 65.1%; pitch 2 on 78.0% / 71.6%; fastball share 52.7% / 45.3%; 3-2 pool one kind 86.6% / 83.1%. B4: the same as (b) for FB+SL and FB+CB (81 / 0 / 3,857 (2,310) and 82 / 0 / 3,321 (1,957)); FB+CH and FB+SL+CH change less than under (b) (190 and 228 calls changed, against 1,609 and 1,736). Fastball-then-changeup: all 11,935 / 13,946, of them 3,886 / 3,755 right after a fastball-kind whiff or foul (1,039 / 921 after a whiff). Read-through: 1 row changes (27, "Curveball off today": fastball chase up becomes fastball strike, label "sets up the changeup next (he's seen this one)"). 3-0 / 3-1: no generated call changes.

**What it takes.** (a) is ruling C1 and changes nothing now. (b) or (c) would need an engine job: contract 4.2 step 4, `app/engine_v14.js:1172-1174` (for (c), line 1174 only), and the tests. The same answer settles **B4**: (c) is B4's option (b), (a) is B4's option (a), and (b) also removes the starts group.

**Evidence.** `v14/job10e2/three_columns.md` tables 1-9; `v14/job10e2/tables.md` sections A1-A3, B, C, D, E, F, G; `v14/job10e2/atbats.md`; `v14/job10e2/b4grid.md`; `v14/job10e2/READTHROUGH.md` ("Rows where the three versions differ"); `v14/job10e2/threeball.md`.

**Recommendation (the builder's own; it changes nothing).** (c). It removes every B4 whole-pool fastball chase-up on the grid, as (b) does, while changing about half as many calls as (b); it keeps finishing a setup and the missed pitch as they are; it changes one read-through row against nine, and no 3-0 / 3-1 call. On the other side: (c) leaves the fastball-then-changeup calls right after a fastball swing-and-miss nearly as they are under (a) (sections 3 and 11), and (c) gives the lowest fastball share of the three. Drew rules.

## 3. Fastball then changeup, right after a fastball swing-and-miss or foul

Definitions. "Finishes fastball-then-changeup": the called pitch's own close entry lists setup 3's base term (`s3_base`: a pitch of kind FB, SI or FC, then a changeup) in `finishes`. **Open** = setup 3 not used yet against this hitter (the engine's finishes-group test, `app/engine_v14.js:1169`); **used** = already used (the label then adds "(he's seen this one)"); **all** = either. "Right after a fastball swing-and-miss or foul" = the previous pitch of the same at-bat had kind FB, SI or FC and result whiff or foul (piece 6's trigger, Drew's "late on the fastball"). "What the missed group would have called" = the engine's own draw rule run on the close calls marked missed, same `u`, same weights; "none" = no close call was marked missed.

From `v14/job10e2/tables.md` section G (World P / World R):

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Calls finishing setup 3, open | 9,372 (5.1%) / 10,969 (5.9%) | 4,339 (2.4%) / 4,764 (2.6%) | 8,456 (4.6%) / 9,738 (5.2%) |
| … used | 4,284 (2.4%) / 5,551 (3.0%) | 1,494 (0.8%) / 1,745 (0.9%) | 3,479 (1.9%) / 4,208 (2.3%) |
| … all | 13,656 (7.5%) / 16,520 (8.9%) | 5,833 (3.2%) / 6,509 (3.5%) | 11,935 (6.5%) / 13,946 (7.5%) |
| Of all, right after a fastball-kind whiff | 1,168 (8.6%) / 1,106 (6.7%) | 82 (1.4%) / 75 (1.2%) | 1,039 (8.7%) / 921 (6.6%) |
| Of all, right after a fastball-kind foul | 3,011 (22.0%) / 3,155 (19.1%) | 1,412 (24.2%) / 1,410 (21.7%) | 2,847 (23.9%) / 2,834 (20.3%) |
| Pitches right after a fastball-kind whiff or foul | 23,109 / 20,588 | 22,061 / 19,818 | 21,627 / 19,111 |
| … whose call finishes setup 3, open / used / all | 3,068 / 1,111 / 4,179 ; 2,938 / 1,323 / 4,261 | 1,136 / 358 / 1,494 ; 1,065 / 420 / 1,485 | 2,898 / 988 / 3,886 ; 2,668 / 1,087 / 3,755 |

The whiff / foul note: after a fastball whiff, the fastball's own kind is marked missed; after a fastball foul it is not (his latest swing at the fastball was a foul), so only an earlier missed kind can be marked.

What the missed group would have called, for the calls finishing setup 3 (all, open plus used) right after a fastball:
- After a **whiff**, (a) World P: none 70; FB strike 271, FB chase down 237, FB chase up 110, FB chase away 88, SI strike 88, FC strike 73, CH chase down 70, SI chase down 69, FC chase up 54, CH strike 29, others 9. (c) World P: none 54; FB strike 260, FB chase down 217, FB chase up 106, FB chase away 76, SI chase down 69, SI strike 61, CH chase down 58, FC strike 53, FC chase up 42, CH strike 27, others 16. (b) World P: none 49; CH chase down 19, CH strike 14 (under (b) the missed group decides first, so the calls left here are ones where it would itself call the changeup).
- After a **foul**, (a) World P: none 2,765; CH chase down 115, CH strike 113, others 18. (c) World P: none 2,560; CH chase down 155, CH strike 114, others 18. (b) World P: none 1,337; CH strike 48, CH chase down 27.
- World R and the open / used split are in `tables.md` section G (G5) and `three_columns.md` table 6.

Check (pass rule 10): `ok on the off path, calls drawn among missed whose missed_pick equals the call: 91789 of 91789; open plus used equals all, and G3's three parts add up to G2, in every column; G4's whiff and foul parts add up`.

## 4. B4's size under each version (`v14/job10e2/b4grid.md`)

Job 10d's grid, copied verbatim: 12 counts x 4 arsenals, 720 situations per cell, the same situation and seed for all three versions, no swings in the log (the missed group never steps in, piece 6 never fires). CU = fastball chase-up called; WHOLE = the chase-up is the whole pool while a better fastball strike is close and left out; OPEN = drawn among all close calls with two or more; FS = fastball strike called.

| Arsenal | Count | Version | CU | WHOLE | OPEN | OPEN, off-speed called | FS | Changed from (a) |
|---|---|---|---|---|---|---|---|---|
| FB+SL | 0-1 | (a) / (b) / (c) | 275 / 41 / 41 | 275 / 0 / 0 | 310 / 585 / 585 | 73 / 175 / 175 | 372 / 493 / 493 | — / 234 / 234 |
| FB+SL | 1-0 | (a) / (b) / (c) | 51 / 8 / 8 | 51 / 0 / 0 | 317 / 368 / 368 | 77 / 90 / 90 | 592 / 622 / 622 | — / 43 / 43 |
| FB+SL | 1-1 | (a) / (b) / (c) | 76 / 13 / 13 | 76 / 0 / 0 | 415 / 491 / 491 | 142 / 168 / 168 | 496 / 533 / 533 | — / 63 / 63 |
| FB+SL | 2-2 | (a) / (b) / (c) | 25 / 3 / 3 | 25 / 0 / 0 | 514 / 539 / 539 | 498 / 511 / 511 | 16 / 24 / 24 | — / 22 / 22 |
| FB+SL | 8 counts | (a) / (b) / (c) | 510 / 81 / 81 | 484 / 0 / 0 | 2,664 / 3,857 / 3,857 | 1,811 / 2,310 / 2,310 | 1,577 / 2,171 / 2,171 | — / 827 / 827 |
| FB+CB | 0-1 | (a) / (b) / (c) | 255 / 41 / 41 | 255 / 0 / 0 | 307 / 562 / 562 | 118 / 217 / 217 | 343 / 450 / 450 | — / 214 / 214 |
| FB+CB | 1-0 | (a) / (b) / (c) | 32 / 2 / 2 | 32 / 0 / 0 | 333 / 365 / 365 | 108 / 121 / 121 | 579 / 594 / 594 | — / 30 / 30 |
| FB+CB | 1-1 | (a) / (b) / (c) | 77 / 15 / 15 | 77 / 0 / 0 | 461 / 538 / 538 | 170 / 195 / 195 | 450 / 487 / 487 | — / 62 / 62 |
| FB+CB | 2-2 | (a) / (b) / (c) | 40 / 2 / 2 | 40 / 0 / 0 | 483 / 523 / 523 | 448 / 472 / 472 | 35 / 48 / 48 | — / 38 / 38 |
| FB+CB | 8 counts | (a) / (b) / (c) | 558 / 82 / 82 | 521 / 0 / 0 | 2,269 / 3,321 / 3,321 | 1,508 / 1,957 / 1,957 | 1,632 / 2,117 / 2,117 | — / 767 / 767 |
| FB+CH | 8 counts | (a) / (b) / (c) | 16 / 129 / 12 | 0 / 0 / 0 | 0 / 3,595 / 585 | 0 / 1,902 / 175 | 1,616 / 2,551 / 1,445 | — / 1,609 / 190 |
| FB+SL+CH | 8 counts | (a) / (b) / (c) | 6 / 59 / 7 | 0 / 0 / 0 | 998 / 3,850 / 1,970 | 998 / 2,572 / 1,405 | 1,381 / 1,912 / 1,271 | — / 1,736 / 228 |

Totals over all 12 counts and every cell are in `b4grid.md`. Check (pass rule 8): `ok version (a)'s CU and WHOLE equal the "new" side of v14/job10e2/chaseup_today.txt in 48 of 48 cells`.

## 5. Read-through (`v14/job10e2/READTHROUGH.md`; every row proposed; Drew grades)

Rows where the three versions differ (same state, same seed; pitch, intent, spot or label):

| # | Situation | Count | (a) filter on: call; label; drawn among | (b) filter off: call; label; drawn among | (c) starts only label: call; label; drawn among |
|---|---|---|---|---|---|
| 15 | Hitter who missed a slider earlier | 0-1 | Fastball, strike, no spot; "Follows the first-pitch breaking ball he took for a strike."; finishes | Slider, strike, no spot; "Back to the pitch he missed earlier."; missed | Fastball, strike, no spot; "Follows the first-pitch breaking ball he took for a strike."; finishes |
| 20 | The same 3-1, up 8 in the 2nd | 3-1 | Changeup, strike, no spot; "Finishes the setup: fastball, now the changeup."; finishes | Curveball, strike, no spot; none; all | Changeup, strike, no spot; "Finishes the setup: fastball, now the changeup."; finishes |
| 27 | Curveball off today | 1-1 | Fastball, chase up, spot chase up (pro data); "Good setup pitch: fastball up sets up the off-speed pitch low."; starts | Fastball, strike, no spot; "Good setup pitch: sets up the changeup next (he's seen this one)."; all | Fastball, strike, no spot; "Good setup pitch: sets up the changeup next (he's seen this one)."; all |
| 31 | Walk spot: tie, runner on third, bottom 7th | 3-0 | Changeup, strike, no spot; "Finishes the setup: fastball, now the changeup."; finishes | Curveball, strike, no spot; none; all | Changeup, strike, no spot; "Finishes the setup: fastball, now the changeup."; finishes |
| 33 | Setup 1: fastball up, then off-speed | 0-1 | Curveball, strike, spot down (setup); "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; finishes | Fastball, strike, no spot; "Good setup pitch: sets up the changeup next."; all | Curveball, strike, spot down (setup); "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; finishes |
| 34 | Setup 1 bonus: riding fastball up, then 12-6 curve or split | 1-1 | Curveball, strike, spot down (setup); "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; finishes | Fastball, strike, spot up (setup); "Good setup pitch: fastball up sets up the off-speed pitch low."; all | Curveball, strike, spot down (setup); "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; finishes |
| 35 | Setup 2: fastball in, then off-speed away | 0-1 | Slider, strike, spot away (setup); "Finishes the setup: fastball in, now the off-speed pitch for a strike."; finishes | Fastball, strike, no spot; "Good setup pitch: sets up the changeup next."; all | Slider, strike, spot away (setup); "Finishes the setup: fastball in, now the off-speed pitch for a strike."; finishes |
| 40 | Setup 9: first-pitch curveball taken for a strike | 0-1 | Fastball, chase up, spot chase up (pro data); "Follows the first-pitch breaking ball he took for a strike."; finishes | Curveball, strike, no spot; none; all | Fastball, chase up, spot chase up (pro data); "Follows the first-pitch breaking ball he took for a strike."; finishes |
| 41 | Front door: sinker to a lefty | 1-2 | Sinker, strike, spot in (door); "Front door sinker: starts at his hip, comes back over the inside corner."; finishes | Changeup, strike, no spot; none; all | Sinker, strike, spot in (door); "Front door sinker: starts at his hip, comes back over the inside corner."; finishes |

9 of 42 rows differ. Rows where only the reason line differs (call, spot and label the same in all three): 6.

The rows at 3-0 / 3-1 (`threeball.md` (c)): rows 4, 5, 6, 7, 19, 32 give the same call under all three versions; rows 20 and 31 give Changeup strike (finishes) under (a) and (c), Curveball strike (all) under (b). Test 1's rule holds in every row under every version.

## 6. How it was measured

- **The versions** are `app/engine_v14.js` with lines replaced in memory (`v14/job10e/lib.js` `variantSource` / `loadEngine`), copies for the record in `$PITCHIQ_DATA/fits/v14/job10e2/engines/` (`variants.txt`): (a) `on`, no change; (b) `off`, lines 1172 and 1174 removed and 1173's `else if` made `if`; (c) `startlabel`, line 1174 removed and nothing else; reference `none`, lines 1172-1174 removed (not one of Drew's three; kept for pass rule 6).
- **Games, seeds, states:** the same as job 10e. Full games: nine pitchers, 27 at-bats a game; World P 100 games per pitcher per lineup in the plain default situation; World R 200 games per pitcher from the first 200 accepted shells of `shells.json`; pitch seed `30000000 + 10000 g + 100 a + j`; outcomes from the engine's own chances. At-bat check: 2,000 at-bats, generator seed 14, pitch seed `14000000 + 100 i + j`. Read-through: the 42 rows of `v14/job9/cases.js`, logs made by the `on` engine, seed 20261205.
- **Each version plays its own games**, from the same first states and seeds; after the first call that differs, the games drift apart (OPEN_MINORS job C item 1). This job reads Drew's "on the same games" as: the same starting states and seeds, each version playing its own path, plus table D, which compares the calls of (b) and (c) with (a) in the same state with the same seed along the (a) path.
- **Fastball-then-changeup and B4** definitions: sections 3 and 4.
- No HS data was read: `shells.json` was used as it is (sha256 unchanged), `shells.py` was not run, nothing after 2023.

## 7. Proof

Guard (start, `v14/job10e2/guard.txt`, last line): `0 failures`; guard at the end: `0 failures`.

Engine tests (`test_before.txt` and `test_after.txt` end the same way):
```
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   52 with p6_whiff = 0, the engine is the engine before job 10g exactly (16902 test-1 situations and 16905 gen38 situations: same result as the engine at 8d0f40f9 on its bundle (bundle_hash, code_version, late_fastball taken out); explain of the call the same without x6)
ALL TESTS PASSED
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
```

Hashes: `hashes_before.txt` (23 repo files plus `shells.json`) all equal the prompt's step 0 values (checked by script: `ALLMATCH`); bundle own hash `74ae6669…e266`; generator slice `ba5f1aa0…5cfa` (at `567faf44` and on disk). `hashes_after.txt` equals the first seven lines of `hashes_before.txt` (`HASHES_SAME`):
```
1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 *app/engine_v14.js
7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3 *app/engine_v14_bundle.json
a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc *app/engine_v14_test.js
c3b4fe4b9f2b4fb876a2fd488462c425dc0f80a094f5c7df1f03c0aff04070bb *app/engine_v14_bench.html
927cb0f615a890a6126ec999d244f62f83aeb4b6f9606c4beb28274697bb1b8d *app/fixtures/engine_v14_chances.json
6c002bee9374017f4f1e4d53a738b715de5d331a59958ecc987d2b719dc400f4 *docs/SPEC_v14_output_contract.md
6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 *app/engine.js
```
`git status --short app docs/SPEC_v14_output_contract.md` printed nothing.

`variants.txt` (pass rule 4): the four copies' sha256 equal the in-memory texts (`ok`); `diff`: `on` none; `off` 1172-1174; `none` 1172-1174; `startlabel` 1174 only.

`selfcheck.txt` (pass rule 5):
```
ok   1 the three filter lines are each found exactly once, and the three edited engines load (found L1 1, L2 1, L3 1; edited engines loaded 3 of 3)
ok   2 filter on = the unmodified engine (2042 of 2042 whole results identical as JSON: 42 of 42 read-through rows, 2000 of 2000 generated situations)
ok   3 filter off does exactly what step 2 says (variant off) (... picks that differ from on: 60 ...; a close call marked missed in 709, of them the call equals lib.missedPick(on result) in 709)
ok   3 filter none does exactly what step 2 says (variant none) (... picks that differ from on: 188 ...)
ok   3 filter starts only label does exactly what step 2 says (variant startlabel) (of 2042: draw.close, draw.u, values and walk_option identical to on in 2042; pick equals the pick worked out outside the engine in 2042; draw.among as expected in 2042; picks that differ from on: 40 (a count, not judged); draw.among never starts in 2042; no "start a setup" / "starts a setup" in the reason line in 2042; pick the same as on in 2002, of them spot, spot source and label the same as on in 2002)
ok   4 same seed, same result (tasks 0 and 1 of games.js run twice) (part_000.jsonl 915cea71f5807356 / 915cea71f5807356 same; part_001.jsonl 073a34de0392fc28 / 073a34de0392fc28 same)
ok   5 serial equals parallel (every 10th task) (11 of 11 part files have the same sha256; see serial_vs_parallel.txt)
FAIL 6 the at-bat check's on column reproduces job 9c (on column: 7419 (3.71); 21.1% of 2789; 2.9%; 69.1%; 64.5%; job 9c: 7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%)
ok   7 read-through logs add up (42 rows, 38 with an at-bat log (4 at 0-0 with none): replay reaches the row's count in 38; no "don't add up to the count" note in 38)
```
Check 6 is reported, not required (expected, as `rev18_job10f/selfcheck.txt` line 8). `serial_vs_parallel.txt` last lines: `11 of 11 equal`, `serial run of 11 tasks: 206 s`. Games: `parallel run of 108 tasks on 22 workers: 110 s`; 108 part files.

`repro.txt` (pass rule 6):
```
summary.json: ok (1522 values of the old file compared; label and run left out)
atbats.md: ok (5 rows x on, off, none)
readthrough.json: ok (42 rows, 1502 values of the old rows compared)
ok
```

Headers (pass rule 7): the 108 part files carry one run header; `summary.json`'s `run` equals it; the `Run inputs` line of `tables.md`, `atbats.md`, `READTHROUGH.md`, `selfcheck.txt` and `serial_vs_parallel.txt` is the same line (same md5 in all five):
```
Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 2e0fbcad3ebd1a74bb25e4890151111fab6acddf (test file modified: false).
```

Section G's check (pass rule 10): `ok on the off path, calls drawn among missed whose missed_pick equals the call: 91789 of 91789; open plus used equals all, and G3's three parts add up to G2, in every column; G4's whiff and foul parts add up`.

`b4grid.js` (pass rule 8): `ok version (a)'s CU and WHOLE equal the "new" side of v14/job10e2/chaseup_today.txt in 48 of 48 cells`.

`threeball.js` (pass rule 9):
```
ok (a) generated situations: intent strike and spot null on 12000 calls (2,000 at 3-0 and 2,000 at 3-1, three versions)
ok (b) the games: intent strike and spot null on every 3-0 / 3-1 call of the 108 part files, four paths (74877 calls)
ok (c) the read-through rows at 3-0 / 3-1 (4, 5, 6, 7, 19, 20, 31, 32): test 1's rule holds under the three versions
```

Each `git status --porcelain v14/job10e v14/job10e2/*.js` before steps 3, 4 and 5 printed `clean`.

Push: `2e0fbcad..5edfc3ca  feat/v14-partner -> feat/v14-partner`. `git log --oneline -6`:
```
5edfc3ca V1.4 job 10e2: job 10e's measures on the final engine and bundle, three versions (filter on, off, starts only label); fastball-then-changeup after a fastball whiff or foul; B4 grid; 3-0/3-1 checks; the filter question parked for Drew
2e0fbcad V1.4 job 10e2 scripts: version (c) (starts only label: engine line 1174 removed in memory), fastball-then-changeup counts, outputs by --outdir; B4 grid, 3-0/3-1 and reproduction checks
4784a313 V1.4 job 10e2: pass rules, written before any number of the three versions is read
ec2e5765 V1.4 loop: job 10f done after two clean reviews; step 5 build starts
a150d409 V1.4 loop: job 10f fix logged; reviews 3-4 start
925b9662 V1.4 job 10f, after review 1 and 2: tag-pair ratios named by outcome, test 61 (independent recompute), tagged-pitcher run
```

OPEN_MINORS job C item 2: the fix from `07ac29ff` held (headers on every output, no script wrote `v14/READTHROUGH_job10e.md`, the generator pinned by its sha256). The two leftovers were handled by procedure: the scripts were committed and pushed before any run (SCRIPTS `2e0fbcad`), and a new label `c2_final` started from an empty folder, holding exactly 108 part files with one header.

## 8. Existing files changed

- `v14/job10e/lib.js`: variant `startlabel` (`VARIANTS`, `VARIANT_NAMES`); `variantSource` split out of `loadEngine`; `labelDir(label, a)` with `--outdir`; helpers `fin3` and `missedPick`.
- `v14/job10e/games.js`: the `startlabel` paired call on the `on` path; columns `sl_*`, `fin3`, `missed_pick`.
- `v14/job10e/tables.js`: four-variant columns, D and D2 with `startlabel`, section G and its check line, `--outdir`.
- `v14/job10e/atbats.js`: fourth column `startlabel`, "all four", `--outdir`.
- `v14/job10e/readthrough.js`: the starts-only-label line per row, the new `readthrough.json` fields, the table "Rows where the three versions differ", `--outdir`.
- `v14/job10e/selfcheck.js`: checks 1 and 3 for three variants, with the additions for `startlabel` and `off`; `--outdir`.
- Nothing else outside `v14/job10e2/` and this report.

## 9. Anything not done exactly as written

- This report was not written to the repo by the builder: its tool refused to write the file. The text was returned to the loop manager.
- Section G (and table 6) show open / used / all as three rows next to each other, not three columns inside one cell (the table already has eight columns).
- `threeball.js` check (b) also requires 108 part files and at least one 3-0 / 3-1 call; check (c) also requires at least one row at 3-0 / 3-1. These only make an empty run fail; both held.
- Lines now out of date elsewhere (not edited): `v14/REPORT_job10e.md` and `v14/job10e/atbats.js`'s header comment say the scripts have three variants (now four); `v14/job10e/readthrough.js`'s header comment still says "filter-off call".

## 10. Decided by the loop

The planner's list:
1. Version (c) is made the way job 10e made `off` and `none`: one line text (`L3`, `app/engine_v14.js:1174`) replaced by nothing in memory (`lib.loadEngine`), plus a scratch copy outside the repo for the record (`$J/engines/`). Spots (starting spots included), the close list, values, walk option and the label rule are untouched; only the reason line's starts sentence disappears, as a consequence of the one line.
2. Variant name `startlabel`, appended to `VARIANT_NAMES` after `on`, `off`, `none`, so every existing column keeps its place and its numbers.
3. The reference version `none` stays as a fourth path in the games, tables and at-bat check. It is not one of Drew's three and is labelled "reference"; the three-column file leaves it out. The read-through adds (c) next to (a) and (b) only.
4. Outputs go to `v14/job10e2/` through one new option, `--outdir <dir>`; without it, `v14/job10e/<label>` as before. Label `c2_final`; part files under `$PITCHIQ_DATA/fits/v14/job10e/c2_final/`.
5. Same games, seeds and states as job 10e. No no-changeup pitcher added; B4's size comes from job 10d's grid under the three versions.
6. The fastball-then-changeup definitions: the call's own close entry lists `s3_base` in `finishes`, reported as all / open / used; previous pitch of the same at-bat a fastball-kind whiff or foul; the missed group's pick by the engine's own draw rule, "none" when no close call is marked missed. Counted on each version's own path.
7. "Open draw" = drawn among all close calls with two or more of them.
8. The 3-0 / 3-1 check uses job 10f's settings for generated situations, adds every 3-0/3-1 call in the games, and the read-through rows at 3-0/3-1 with their coach choices under test 1's rule as `v14/job10g/compare.js:77-93` writes it.
9. Soundness by reproduction: `on`, `off` and `none` must come back field for field against `rev18_job10f`.
10. The scripts commit is pushed before any run.
11. `v14/REPORT_job10e.md` is not edited.
12. Rounding and layout as job 10e's tables.

The builder's own choices of that kind:
13. Open / used / all as three adjacent rows in section G (`v14/job10e/tables.js` section G), closest to the existing row-per-measure tables.
14. The missed group's pick is named by app kind and intent ("FB strike", "CH chase down"), with "none" listed first, then by count (`tables.js` `mixN`), as in the prompt's examples.
15. In section G, "previous pitch anything else" includes the first pitch of an at-bat (it has no previous pitch).
16. `repro.js` compares leaf values with strict equality; arrays must have the same length.
17. `b4grid.js` uses `lib.poolOf` for chaseup.js's `poolOf` (lines 47-54, not in the copied ranges; the same logic).
18. The read-through "three versions differ" key is pitch, intent, spot and label (`why.setup.line`); "reason line only" counts rows where those agree and `why.line` differs.

## 11. For Drew to look at (plain facts, no verdicts)

- **Late on the fastball (RULINGS lines 14-15; E1, "fewer off-speed misses on the next pitch").** Right after a fastball swing-and-miss, (a) calls a changeup that finishes fastball-then-changeup 1,168 / 1,106 times (15.5% / 16.6% of those pitches); (c) 1,039 / 921 (15.0% / 14.9%); (b) 82 / 75 (1.2% / 1.2%). In most of those (a) and (c) calls, the missed group would have gone back to a fastball (FB strike, chase down, chase up, chase away; SI; FC). Under (a) and (c) the finishes group decides before the missed group, so this does not depend on the starts group; only (b) changes it.
- **Missed pitch stays its own group (RULINGS lines 8-9).** The same fact from the other side: after a fastball whiff the fastball is marked missed, but a close changeup that finishes setup 3 comes first in (a) and (c).
- **The first pitch of an at-bat** becomes much harder to guess without the starts group: scout 82.5% / 79.2% under (a) against 72.2% / 65.6% (b) and 71.8% / 65.1% (c); from pitch 2 on, (c) is close to (a) and (b) is easier to guess.
- **Fastball share** goes down under (c): 52.7% / 45.3% against 57.3% / 50.0% under (a). In table D the calls (c) changes take away mostly FB (7,506 / 9,074), FC and SI, and put in SL, CB and CH.
- **Row 27 ("Curveball off today")** is the only read-through row (c) changes: fastball chase up (starts) becomes fastball strike with the label "Good setup pitch: sets up the changeup next (he's seen this one)."
- **3-0 / 3-1:** under (b), rows 20 and 31 change from a changeup strike that finishes setup 3 to a curveball strike; (c) keeps them.
