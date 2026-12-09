# V1.4 job 10i: the edge that keeps a call that starts nothing in the draw (option B)

Run inputs: engine `app/engine_v14.js` sha256 af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d (engine_v14 job10i (contract rev 19)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 9c767e9e4a08d26d50db89a991f474d527685b6db01df38f8d9a4c13cc32bc4f; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit ad08495aadb24e6dbdb893dd512536fd7ae0717f (test file modified: false).

For every group-3 draw whose pool keeps a close call that starts no open setup: the edge between that call and the worst
starter, as a share of the close margin (0.010 x L, or 0.010 runs in a decided game). Per draw, the smallest edge is
counted (the kept call nearest the worst starter). Every close call is "too close to tell apart" by the engine's only test,
so any edge above 0 keeps the call in.

## Distribution (each bin on its own)

| Source | Draws | under 1% | 1% to under 5% | 5% to under 10% | 10% to under 25% | 25% to under 50% | 50% or more |
|---|---|---|---|---|---|---|---|
| Job 10d's B4 grid (34,560 situations) | 2,131 | 34 (1.6%) | 109 (5.1%) | 188 (8.8%) | 377 (17.7%) | 624 (29.3%) | 799 (37.5%) |
| Games, World P (plain) | 10,479 | 214 (2.0%) | 861 (8.2%) | 1025 (9.8%) | 2641 (25.2%) | 2993 (28.6%) | 2745 (26.2%) |
| Games, World R (real) | 17,988 | 538 (3.0%) | 1998 (11.1%) | 2087 (11.6%) | 4545 (25.3%) | 4733 (26.3%) | 4087 (22.7%) |

## Cumulative (edge under 1%, 5%, 10%, 25%, 50% of the margin)

| Source | Draws | under 1% | under 5% | under 10% | under 25% | under 50% |
|---|---|---|---|---|---|---|
| Job 10d's B4 grid | 2,131 | 34 (1.6%) | 143 (6.7%) | 331 (15.5%) | 708 (33.2%) | 1332 (62.5%) |
| Games, World P (plain) | 10,479 | 214 (2.0%) | 1075 (10.3%) | 2100 (20.0%) | 4741 (45.2%) | 7734 (73.8%) |
| Games, World R (real) | 17,988 | 538 (3.0%) | 2536 (14.1%) | 4623 (25.7%) | 9168 (51.0%) | 13901 (77.3%) |

Grid check against review 2 (2,131 draws; 34 under 1%, 143 under 5%, 331 under 10%): agree. Group-3 draws on the grid: 5,587.

Read-through: row 18: kept Changeup|strike (0.49244314928492644) over worst starter Curveball|strike (0.49240209185060174), edge 4.84% of the margin; row 27: kept Changeup|strike (0.5427534869911886) over worst starter Fastball|chase_up (0.5427178676620107), edge 2.69% of the margin. Rows with such a draw: 18, 27.

Grid examples: FB+SL 0-1 678: call Slider strike (label null); kept Slider|strike 0.16912796733871874 over worst starter Fastball|chase_up 0.16912789086757157, edge 0.012% of the margin; chase-up chance now 23.7%, if every close call were mixed 19.1%, strike / chase-up weight ratio 2.220 either way.

First grid draws with an edge under 1% of the margin:
- FB+SL 0-0 k 78: Fastball|strike 0.879075641265699 over Slider|strike 0.879073847598172, edge 0.250% of the margin, called Slider strike
- FB+SL 0-0 k 104: Fastball|strike 0.5190124238754975 over Slider|strike 0.5190016016969033, edge 0.995% of the margin, called Fastball strike
- FB+SL 0-0 k 106: Fastball|strike 0.5190124238754975 over Slider|strike 0.5190016016969033, edge 0.995% of the margin, called Slider strike
- FB+SL 0-0 k 221: Fastball|strike 0.4212163179813909 over Slider|strike 0.42121057470870416, edge 0.648% of the margin, called Fastball strike
- FB+SL 0-0 k 557: Slider|chase_down 0.7915071798664857 over Fastball|chase_up 0.7915042244203159, edge 0.310% of the margin, called Fastball chase_up

## The boost

When the pool holds a fastball's chase-up and a better strike of the same fastball, dropping the close calls that are worse
than every starter raises the chase-up's chance against mixing every close call; the ratio between those two calls stays
the same (both stay in the pool with their own weights).

| Source | Draws holding a chase-up and a better strike of the same fastball | Of them raised (something dropped) |
|---|---|---|
| Job 10d's B4 grid | 1335 | 603 (45.2%) |
| Games, World P (plain) | 3993 | 1917 (48.0%) |
| Games, World R (real) | 17517 | 8540 (48.8%) |

On the grid, 1322 of the 1335 such draws are group-3 draws (review 2 counted those: 1,322 with 603 raised); the
other 13 are drawn among all close calls (no setup call is close, or the game is decided), where nothing is dropped.

Example: FB+CB 0-1 320: call Fastball strike (label null); kept Fastball|strike 0.48126637205389045 over worst starter Fastball|chase_up 0.4804784132520966, edge 27.675% of the margin; chase-up chance now 42.0%, if every close call were mixed 19.1%, strike / chase-up weight ratio 1.383 either way.
