# V1.4 job 2: data checks, then the engine's data file (the bundle)

**Part A passes (A1 under Drew's Dec 5 ruling: only fastball drops of more than 8 mph count, 1 of 2,935 pitchers; A2
passed; A3: 98.8% of pitches have a lineup spot). Part B ran with B3 as Drew replaced it, and the bundle is built:
hash `da10cea08fcbc819b685c0d015af8a8220674bd467b635070633870003838308`. The loader test passes (0 failures). One
thing Drew should look at first: B3's grade slopes hit the zero floor for 5 of the 8 off-speed measures, so in this
bundle the strike grade does nothing for curveballs, sliders and change-ups, and the confidence grade does nothing for
sliders and change-ups (details under B3).**

Sections 0 and A (choices and bars) were committed in 8233ff6 before any check ran; section 0b in 1c80d2a before Part
B first ran; section 0c (the replaced B3) in d2bc3ef before this run. Drew removed the 100-pitch cutoff after seeing
only how many pitchers qualified at each cutoff, not any spread or g value.

Bundle: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json` (215,155 bytes), copy at `app/engine_v14_bundle.json`,
built at commit d2bc3ef. Sources of every number: `v14/bundle/SOURCES.md`. Every table: the appendix at the end.

## Job 5 rebuild (Dec 5 night): chase and spot numbers from pitches aimed with normal misses (contract rev 10)

New bundle hash: `1c1d1a162bf250cfc17c986aeadeeff5988e8845d28d5c20e5923556a2302393` (job 4: `9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3`). Parallel and one-at-a-time builds give the same hash; the loader test passes with 0 failures (it now also checks `chase_model`). Only `chase`, `inplay_adj`, `wp`, `spots` and the new `chase_model` changed; `code_commit` changed with the code.

Top-level fields that differ from job 4: chase, chase_model, inplay_adj, spots, wp.

### What aiming with misses changed, in plain words

Before, a chase call was judged only on pitches that ended up in the chase band, as if the pitcher always hit his spot,
while a strike call carried every miss HS pitchers make. Now both are judged the same way: a pitch aimed at a spot lands
anywhere within about a foot of it (a Single-A pitcher with below-average command). A curveball aimed half a foot under
the zone sometimes bounces, sometimes stays in the zone and sometimes hangs. So the chase numbers moved toward the zone's:

- **Curveball in the dirt, two strikes:** 1.41 times the swings and misses of a curveball aimed in the zone (job 4: 1.91
  times an average curveball), and 1.20 times the balls (job 4: 1.05).
- **At 3-2 with the bases loaded, 2 outs, tied in the 7th (check 1):** the curveball in the dirt is now a ball 46.5% of
  the time instead of 42.7%, and a swing and miss 22.0% instead of 31.4%. Its value fell from 0.3977 (a hair above the
  curveball strike's 0.3972) to 0.3821, so it is no longer a close call.
- **Every chase ratio now passes the basic check:** more balls (all 75 cells above 1) and fewer balls in play (all 75
  below 1; job 4 had one cell, change-up chase away at two strikes, above 1).
- **Balls in play:** the in-play adjustments shrank to under 0.02 runs. For `chase_down` they turned slightly positive
  (+0.0005 to +0.0061 runs): a pitch aimed in the dirt that misses up comes into the middle of the plate, while "anywhere
  in the zone" includes the corners and the top (where misses become weak contact and pop-ups). See `REPORT_job5.md`.
- **Wild pitches:** a fastball aimed half a foot under the zone lands a foot or more under it about 35% of the time.
  Among the pitches that actually landed in the chase-down band in job 4, only 14% of fastballs (26% of curveballs) were
  that low, so the wild-pitch chance per chase-down call rose (fastball 1.9% → 3.3%, curveball 2.6% → 3.2%).
- **Spots:** with misses of about a foot, aiming at the upper, lower, inner or outer third moves where the pitch lands
  only a little. No spot gains more than 0.0095 runs over aiming anywhere in the zone, so no strike call gets a spot from
  the pro table any more (job 4: 34 of 60 cells had one). The standard errors are small (median 0.0002 runs; a split-half
  check gives the same size), so this is the 0.010-run margin deciding, not noise.

### How the numbers are made now

- **Landing grid (Part 1).** 814,988 located Single-A pitches (2021–2025). x = feet toward the batter's far side; z = height on the called zone scaled to 1.9 ft (0 = the called bottom). 2-inch cells, x −2.5…+2.5, z −2.5…+4.0; the outer rows and columns are open-ended. Per HS kind × count group: six outcome rates and the mean run value of balls in play, each cell pulled toward the kind's cell over all count groups (300 pseudo-pitches), and that toward the all-kinds cell. Smallest all-kinds cell: 12 pitches.
- **Misses.** Single-A low command from `fits/v14/miss_spread_inferred_v14.json` (sx, sz in ft): Change-Up [0.788, 0.968], Curveball [0.900, 1.042], Fastball [0.755, 1.031], Slider [0.847, 1.069], other [0.791, 1.032]. "other" has no spread of its own: the four kinds' spreads, weighted by their Single-A pitches. No tier was missing.
- **Aims.** Called zone (pitch-weighted over seasons and sides): inside edge 0.913 ft, away edge 0.940 ft. chase_down [0, −0.5], chase_up [0, 2.3], chase_away [1.440, 0.95]. Anywhere in the zone = a 5 × 5 grid of aims at the centres of 25 equal parts of the called zone, averaged.
- **Ratios** = aimed-at-chase rates ÷ aimed-anywhere-in-zone rates, per kind × intent × count group. **inplay_adj** = ball-in-play run value aimed at the chase point minus aimed in the zone, per count group, combined with weights = the kind's pitches in the group × the chase aim's in-play rate. **wp** = MLB wild-pitch + passed-ball rates for the six height bands of `wp_by_height_v14.json` (MLB section), mixed over where an aimed chase_down pitch lands.
- **Spots** = expected run value aimed anywhere in the zone minus aimed at the middle of the third, same misses, per app kind × count group × side (pull: kind × side × count group → kind × side → all). SE from 1000 game-bootstrap replicates over 2,802 games.

### Chase ratios, job 4 (landed in the band) → job 5 (aimed, with misses), every cell

| Kind | Intent | Count group | ball | hbp | called | whiff | foul | inplay |
|---|---|---|---|---|---|---|---|---|
| Fastball | chase_up | first | 1.671 → 1.276 | 0.045 → 0.803 | 0.175 → 0.603 | 1.626 → 0.950 | 0.685 → 0.839 | 0.334 → 0.680 |
| Fastball | chase_up | ahead | 1.419 → 1.281 | 0.081 → 0.808 | 0.094 → 0.566 | 1.798 → 0.959 | 0.846 → 0.848 | 0.413 → 0.681 |
| Fastball | chase_up | even | 1.496 → 1.284 | 0.005 → 0.806 | 0.145 → 0.569 | 1.719 → 0.955 | 0.825 → 0.842 | 0.377 → 0.680 |
| Fastball | chase_up | behind | 1.690 → 1.283 | 0.098 → 0.803 | 0.200 → 0.597 | 1.618 → 0.953 | 0.724 → 0.830 | 0.359 → 0.676 |
| Fastball | chase_up | two_strikes | 1.134 → 1.274 | 0.106 → 0.826 | 0.068 → 0.526 | 1.849 → 1.001 | 0.969 → 0.862 | 0.530 → 0.697 |
| Fastball | chase_down | first | 2.002 → 1.334 | 0.000 → 0.186 | 0.168 → 0.667 | 0.750 → 1.030 | 0.304 → 0.564 | 0.338 → 0.648 |
| Fastball | chase_down | ahead | 1.976 → 1.352 | 0.000 → 0.185 | 0.181 → 0.704 | 0.859 → 1.000 | 0.332 → 0.562 | 0.407 → 0.653 |
| Fastball | chase_down | even | 2.085 → 1.354 | 0.000 → 0.185 | 0.198 → 0.707 | 0.778 → 1.000 | 0.374 → 0.566 | 0.425 → 0.653 |
| Fastball | chase_down | behind | 2.094 → 1.346 | 0.000 → 0.187 | 0.199 → 0.681 | 0.792 → 1.008 | 0.347 → 0.570 | 0.416 → 0.655 |
| Fastball | chase_down | two_strikes | 1.906 → 1.397 | 0.000 → 0.181 | 0.223 → 0.751 | 0.872 → 0.964 | 0.459 → 0.560 | 0.552 → 0.649 |
| Fastball | chase_away | first | 1.980 → 1.583 | 0.000 → 0.024 | 0.377 → 0.532 | 0.536 → 0.635 | 0.278 → 0.401 | 0.198 → 0.372 |
| Fastball | chase_away | ahead | 1.993 → 1.615 | 0.000 → 0.026 | 0.445 → 0.556 | 0.640 → 0.645 | 0.380 → 0.421 | 0.255 → 0.387 |
| Fastball | chase_away | even | 2.087 → 1.620 | 0.000 → 0.024 | 0.493 → 0.560 | 0.677 → 0.650 | 0.373 → 0.422 | 0.291 → 0.388 |
| Fastball | chase_away | behind | 2.108 → 1.605 | 0.000 → 0.027 | 0.429 → 0.549 | 0.618 → 0.643 | 0.346 → 0.407 | 0.240 → 0.378 |
| Fastball | chase_away | two_strikes | 1.843 → 1.654 | 0.015 → 0.023 | 0.450 → 0.554 | 0.841 → 0.674 | 0.593 → 0.459 | 0.449 → 0.418 |
| Curveball | chase_up | first | 1.798 → 1.329 | 0.007 → 0.957 | 0.219 → 0.680 | 0.263 → 0.657 | 0.358 → 0.752 | 0.244 → 0.639 |
| Curveball | chase_up | ahead | 1.882 → 1.336 | 0.013 → 0.960 | 0.334 → 0.688 | 0.326 → 0.659 | 0.365 → 0.745 | 0.208 → 0.635 |
| Curveball | chase_up | even | 1.968 → 1.336 | 0.013 → 0.961 | 0.244 → 0.690 | 0.220 → 0.660 | 0.301 → 0.744 | 0.238 → 0.635 |
| Curveball | chase_up | behind | 1.984 → 1.334 | 0.201 → 0.960 | 0.204 → 0.685 | 0.264 → 0.659 | 0.344 → 0.750 | 0.214 → 0.637 |
| Curveball | chase_up | two_strikes | 1.944 → 1.354 | 0.005 → 0.956 | 0.365 → 0.704 | 0.291 → 0.639 | 0.534 → 0.727 | 0.441 → 0.630 |
| Curveball | chase_down | first | 1.386 → 1.214 | 0.000 → 0.323 | 0.112 → 0.574 | 2.586 → 1.408 | 0.922 → 0.685 | 0.555 → 0.691 |
| Curveball | chase_down | ahead | 1.160 → 1.214 | 0.000 → 0.323 | 0.105 → 0.571 | 2.157 → 1.391 | 0.912 → 0.685 | 0.564 → 0.691 |
| Curveball | chase_down | even | 1.203 → 1.215 | 0.000 → 0.323 | 0.102 → 0.569 | 2.172 → 1.385 | 0.894 → 0.686 | 0.573 → 0.690 |
| Curveball | chase_down | behind | 1.311 → 1.215 | 0.000 → 0.323 | 0.095 → 0.571 | 2.379 → 1.394 | 1.036 → 0.686 | 0.606 → 0.690 |
| Curveball | chase_down | two_strikes | 1.045 → 1.203 | 0.000 → 0.325 | 0.060 → 0.555 | 1.907 → 1.411 | 0.865 → 0.708 | 0.579 → 0.697 |
| Curveball | chase_away | first | 1.659 → 1.463 | 0.000 → 0.018 | 0.289 → 0.559 | 0.674 → 0.728 | 0.442 → 0.495 | 0.392 → 0.544 |
| Curveball | chase_away | ahead | 1.633 → 1.471 | 0.000 → 0.018 | 0.327 → 0.567 | 0.795 → 0.728 | 0.438 → 0.493 | 0.512 → 0.546 |
| Curveball | chase_away | even | 1.683 → 1.471 | 0.000 → 0.018 | 0.347 → 0.568 | 0.703 → 0.726 | 0.435 → 0.495 | 0.463 → 0.545 |
| Curveball | chase_away | behind | 1.752 → 1.469 | 0.000 → 0.018 | 0.301 → 0.564 | 0.712 → 0.727 | 0.371 → 0.496 | 0.483 → 0.546 |
| Curveball | chase_away | two_strikes | 1.602 → 1.481 | 0.000 → 0.017 | 0.414 → 0.567 | 0.734 → 0.723 | 0.502 → 0.497 | 0.742 → 0.563 |
| Slider | chase_up | first | 1.946 → 1.351 | 0.005 → 0.877 | 0.240 → 0.713 | 0.308 → 0.606 | 0.369 → 0.747 | 0.156 → 0.642 |
| Slider | chase_up | ahead | 1.970 → 1.364 | 0.012 → 0.879 | 0.258 → 0.727 | 0.408 → 0.616 | 0.455 → 0.739 | 0.277 → 0.639 |
| Slider | chase_up | even | 2.037 → 1.364 | 0.171 → 0.881 | 0.307 → 0.726 | 0.501 → 0.621 | 0.428 → 0.738 | 0.226 → 0.637 |
| Slider | chase_up | behind | 2.174 → 1.361 | 0.010 → 0.880 | 0.249 → 0.720 | 0.303 → 0.610 | 0.410 → 0.742 | 0.237 → 0.640 |
| Slider | chase_up | two_strikes | 1.773 → 1.394 | 0.067 → 0.881 | 0.389 → 0.749 | 0.679 → 0.615 | 0.708 → 0.718 | 0.383 → 0.626 |
| Slider | chase_down | first | 1.413 → 1.196 | 0.000 → 0.279 | 0.148 → 0.583 | 2.057 → 1.392 | 0.568 → 0.694 | 0.385 → 0.709 |
| Slider | chase_down | ahead | 1.259 → 1.198 | 0.000 → 0.278 | 0.117 → 0.573 | 1.731 → 1.363 | 0.688 → 0.696 | 0.484 → 0.712 |
| Slider | chase_down | even | 1.300 → 1.199 | 0.000 → 0.277 | 0.120 → 0.574 | 1.796 → 1.359 | 0.625 → 0.695 | 0.532 → 0.714 |
| Slider | chase_down | behind | 1.419 → 1.197 | 0.000 → 0.278 | 0.135 → 0.578 | 1.903 → 1.374 | 0.610 → 0.695 | 0.482 → 0.712 |
| Slider | chase_down | two_strikes | 1.141 → 1.190 | 0.000 → 0.279 | 0.072 → 0.556 | 1.624 → 1.367 | 0.742 → 0.715 | 0.628 → 0.727 |
| Slider | chase_away | first | 1.698 → 1.493 | 0.000 → 0.018 | 0.311 → 0.533 | 0.909 → 0.750 | 0.363 → 0.461 | 0.319 → 0.520 |
| Slider | chase_away | ahead | 1.601 → 1.506 | 0.000 → 0.018 | 0.383 → 0.543 | 0.976 → 0.758 | 0.465 → 0.466 | 0.453 → 0.521 |
| Slider | chase_away | even | 1.701 → 1.507 | 0.000 → 0.019 | 0.352 → 0.541 | 0.981 → 0.757 | 0.479 → 0.467 | 0.412 → 0.523 |
| Slider | chase_away | behind | 1.805 → 1.502 | 0.000 → 0.018 | 0.368 → 0.538 | 0.942 → 0.755 | 0.384 → 0.464 | 0.326 → 0.523 |
| Slider | chase_away | two_strikes | 1.447 → 1.518 | 0.000 → 0.018 | 0.384 → 0.536 | 0.941 → 0.771 | 0.661 → 0.482 | 0.764 → 0.557 |
| Change-Up | chase_up | first | 1.735 → 1.411 | 0.048 → 0.892 | 0.352 → 0.672 | 0.299 → 0.666 | 0.533 → 0.755 | 0.364 → 0.635 |
| Change-Up | chase_up | ahead | 1.619 → 1.422 | 0.055 → 0.893 | 0.575 → 0.688 | 0.490 → 0.673 | 0.636 → 0.743 | 0.420 → 0.625 |
| Change-Up | chase_up | even | 1.754 → 1.424 | 0.066 → 0.893 | 0.667 → 0.687 | 0.396 → 0.671 | 0.601 → 0.742 | 0.363 → 0.625 |
| Change-Up | chase_up | behind | 1.957 → 1.421 | 0.052 → 0.891 | 0.416 → 0.685 | 0.320 → 0.665 | 0.446 → 0.746 | 0.373 → 0.629 |
| Change-Up | chase_up | two_strikes | 1.564 → 1.447 | 0.352 → 0.895 | 0.813 → 0.707 | 0.599 → 0.667 | 0.790 → 0.728 | 0.549 → 0.617 |
| Change-Up | chase_down | first | 1.432 → 1.318 | 0.000 → 0.213 | 0.134 → 0.542 | 1.546 → 1.279 | 0.542 → 0.617 | 0.384 → 0.628 |
| Change-Up | chase_down | ahead | 1.354 → 1.320 | 0.000 → 0.214 | 0.137 → 0.533 | 1.385 → 1.271 | 0.642 → 0.629 | 0.447 → 0.637 |
| Change-Up | chase_down | even | 1.340 → 1.316 | 0.000 → 0.214 | 0.170 → 0.534 | 1.529 → 1.280 | 0.593 → 0.628 | 0.426 → 0.637 |
| Change-Up | chase_down | behind | 1.404 → 1.314 | 0.000 → 0.214 | 0.138 → 0.533 | 1.654 → 1.286 | 0.561 → 0.624 | 0.413 → 0.635 |
| Change-Up | chase_down | two_strikes | 1.339 → 1.320 | 0.000 → 0.213 | 0.094 → 0.518 | 1.395 → 1.277 | 0.636 → 0.644 | 0.504 → 0.650 |
| Change-Up | chase_away | first | 1.571 → 1.603 | 0.000 → 0.018 | 0.351 → 0.500 | 0.716 → 0.695 | 0.522 → 0.460 | 0.527 → 0.541 |
| Change-Up | chase_away | ahead | 1.411 → 1.612 | 0.000 → 0.018 | 0.489 → 0.496 | 0.844 → 0.703 | 0.635 → 0.467 | 0.670 → 0.547 |
| Change-Up | chase_away | even | 1.498 → 1.614 | 0.000 → 0.018 | 0.364 → 0.495 | 0.646 → 0.696 | 0.679 → 0.468 | 0.803 → 0.550 |
| Change-Up | chase_away | behind | 1.746 → 1.613 | 0.000 → 0.018 | 0.392 → 0.499 | 0.642 → 0.694 | 0.496 → 0.463 | 0.528 → 0.543 |
| Change-Up | chase_away | two_strikes | 1.155 → 1.617 | 0.000 → 0.017 | 0.419 → 0.483 | 0.906 → 0.710 | 0.879 → 0.486 | 1.037 → 0.583 |
| other | chase_up | first | 1.325 → 1.343 | 0.000 → 0.843 | 0.240 → 0.644 | 1.894 → 0.764 | 1.464 → 0.795 | 0.913 → 0.661 |
| other | chase_up | ahead | 1.451 → 1.343 | 0.000 → 0.843 | 0.552 → 0.644 | 0.727 → 0.764 | 0.678 → 0.795 | 0.466 → 0.661 |
| other | chase_up | even | 1.762 → 1.343 | 0.000 → 0.843 | 0.653 → 0.644 | 0.491 → 0.764 | 0.575 → 0.795 | 0.456 → 0.661 |
| other | chase_up | behind | 1.436 → 1.343 | 0.000 → 0.843 | 0.357 → 0.645 | 0.729 → 0.764 | 0.727 → 0.794 | 0.752 → 0.661 |
| other | chase_up | two_strikes | 1.731 → 1.344 | 0.000 → 0.843 | 1.115 → 0.644 | 0.457 → 0.763 | 0.565 → 0.795 | 0.456 → 0.661 |
| other | chase_down | first | 1.202 → 1.283 | 0.000 → 0.222 | 0.037 → 0.624 | 5.672 → 1.227 | 1.275 → 0.624 | 0.532 → 0.671 |
| other | chase_down | ahead | 1.296 → 1.283 | 0.000 → 0.222 | 0.099 → 0.625 | 2.146 → 1.227 | 0.552 → 0.624 | 0.264 → 0.671 |
| other | chase_down | even | 1.545 → 1.283 | 0.000 → 0.222 | 0.119 → 0.625 | 1.541 → 1.226 | 0.472 → 0.624 | 0.281 → 0.671 |
| other | chase_down | behind | 1.253 → 1.283 | 0.000 → 0.222 | 0.072 → 0.624 | 2.489 → 1.227 | 0.563 → 0.624 | 0.482 → 0.671 |
| other | chase_down | two_strikes | 1.489 → 1.283 | 0.000 → 0.222 | 0.251 → 0.625 | 1.403 → 1.226 | 0.422 → 0.624 | 0.259 → 0.671 |
| other | chase_away | first | 1.417 → 1.581 | 0.000 → 0.020 | 0.192 → 0.534 | 1.348 → 0.702 | 1.475 → 0.449 | 0.768 → 0.468 |
| other | chase_away | ahead | 1.546 → 1.582 | 0.000 → 0.020 | 0.436 → 0.535 | 0.558 → 0.702 | 0.621 → 0.449 | 0.437 → 0.468 |
| other | chase_away | even | 1.884 → 1.582 | 0.000 → 0.020 | 0.575 → 0.535 | 0.367 → 0.702 | 0.525 → 0.449 | 0.393 → 0.469 |
| other | chase_away | behind | 1.562 → 1.582 | 0.000 → 0.020 | 0.251 → 0.534 | 0.593 → 0.702 | 0.610 → 0.448 | 0.616 → 0.469 |
| other | chase_away | two_strikes | 1.841 → 1.582 | 0.000 → 0.020 | 0.822 → 0.535 | 0.384 → 0.702 | 0.499 → 0.449 | 0.457 → 0.469 |

Cells with ball ratio above 1: 75 of 75 (job 4: 75). Cells with in-play ratio below 1: 75 of 75 (job 4: 74).

### In-play adjustment (runs; game-bootstrap SE) and wild-pitch chance, job 4 → job 5

| Kind | chase_up | chase_down | chase_away | wp |
|---|---|---|---|---|
| Fastball | -0.0394 → -0.0068 (0.0012) | -0.0199 → +0.0061 (0.0012) | -0.0402 → -0.0064 (0.0020) | 0.0190 → 0.0325 |
| Curveball | -0.0030 → -0.0084 (0.0011) | -0.0181 → +0.0032 (0.0011) | -0.0516 → -0.0090 (0.0017) | 0.0268 → 0.0324 |
| Slider | -0.0675 → -0.0074 (0.0012) | -0.0284 → +0.0031 (0.0011) | -0.0692 → -0.0128 (0.0019) | 0.0221 → 0.0297 |
| Change-Up | -0.0102 → -0.0057 (0.0013) | -0.0355 → +0.0005 (0.0013) | -0.0572 → -0.0163 (0.0020) | 0.0255 → 0.0301 |
| other | -0.0451 → -0.0071 (0.0012) | -0.2325 → +0.0040 (0.0011) | +0.0193 → -0.0106 (0.0019) | 0.0219 → 0.0311 |

SE from 200 game-bootstrap replicates (report only; not in the bundle).

### Spot table, job 4 → job 5

Cells where some spot passes the rule (more than 0.010 runs and 2 SE): job 4 34 of 60, job 5 0 of 60. Largest gain now: +0.0095 runs; largest |gain| in job 4: 0.0509. Spots that crossed the line: 52
- CB|ahead|same up: [+0.0334, 0.0073] → [+0.0009, 0.0001] (no longer suggested)
- CB|ahead|same away: [+0.0253, 0.0066] → [+0.0059, 0.0001] (no longer suggested)
- CB|even|opp up: [+0.0241, 0.0079] → [+0.0011, 0.0001] (no longer suggested)
- CB|even|same up: [+0.0185, 0.0075] → [+0.0009, 0.0001] (no longer suggested)
- CB|two_strikes|opp up: [+0.0272, 0.0075] → [+0.0009, 0.0001] (no longer suggested)
- CB|two_strikes|opp away: [+0.0195, 0.0061] → [+0.0046, 0.0002] (no longer suggested)
- CB|two_strikes|same up: [+0.0194, 0.0079] → [+0.0003, 0.0002] (no longer suggested)
- CB|two_strikes|same away: [+0.0163, 0.0055] → [+0.0062, 0.0002] (no longer suggested)
- CH|ahead|same away: [+0.0254, 0.0082] → [+0.0042, 0.0002] (no longer suggested)
- CH|even|opp away: [+0.0141, 0.0047] → [+0.0053, 0.0002] (no longer suggested)
- CH|even|same down: [+0.0179, 0.0079] → [+0.0087, 0.0002] (no longer suggested)
- CH|even|same away: [+0.0219, 0.0098] → [+0.0043, 0.0002] (no longer suggested)
- CH|first|same away: [+0.0173, 0.0061] → [+0.0043, 0.0002] (no longer suggested)
- CH|two_strikes|opp down: [+0.0152, 0.0039] → [+0.0093, 0.0002] (no longer suggested)
- CH|two_strikes|opp in: [+0.0249, 0.0082] → [-0.0041, 0.0002] (no longer suggested)
- CH|two_strikes|same down: [+0.0172, 0.0056] → [+0.0092, 0.0002] (no longer suggested)
- CH|two_strikes|same away: [+0.0265, 0.0088] → [+0.0042, 0.0002] (no longer suggested)
- FB|ahead|same up: [+0.0120, 0.0035] → [+0.0051, 0.0002] (no longer suggested)
- FB|ahead|same away: [+0.0126, 0.0035] → [+0.0032, 0.0002] (no longer suggested)
- FB|even|opp up: [+0.0116, 0.0044] → [+0.0048, 0.0002] (no longer suggested)
- FB|even|same away: [+0.0160, 0.0039] → [+0.0031, 0.0002] (no longer suggested)
- FB|two_strikes|opp down: [+0.0111, 0.0044] → [+0.0052, 0.0002] (no longer suggested)
- FB|two_strikes|opp away: [+0.0150, 0.0032] → [+0.0048, 0.0002] (no longer suggested)
- FB|two_strikes|same down: [+0.0222, 0.0042] → [+0.0047, 0.0002] (no longer suggested)
- FB|two_strikes|same away: [+0.0301, 0.0030] → [+0.0035, 0.0002] (no longer suggested)
- FC|even|opp away: [+0.0469, 0.0129] → [+0.0038, 0.0002] (no longer suggested)
- FC|first|same away: [+0.0148, 0.0043] → [+0.0045, 0.0002] (no longer suggested)
- FC|two_strikes|opp away: [+0.0509, 0.0109] → [+0.0037, 0.0002] (no longer suggested)
- FC|two_strikes|same down: [+0.0157, 0.0073] → [+0.0079, 0.0002] (no longer suggested)
- FC|two_strikes|same away: [+0.0153, 0.0064] → [+0.0048, 0.0002] (no longer suggested)
- SI|ahead|opp in: [+0.0186, 0.0069] → [-0.0036, 0.0002] (no longer suggested)
- SI|ahead|same up: [+0.0147, 0.0054] → [+0.0030, 0.0002] (no longer suggested)
- SI|ahead|same away: [+0.0142, 0.0051] → [+0.0022, 0.0002] (no longer suggested)
- SI|behind|opp away: [+0.0140, 0.0030] → [+0.0047, 0.0002] (no longer suggested)
- SI|even|opp up: [+0.0179, 0.0075] → [+0.0033, 0.0002] (no longer suggested)
- SI|even|opp away: [+0.0145, 0.0065] → [+0.0046, 0.0002] (no longer suggested)
- SI|even|same away: [+0.0175, 0.0054] → [+0.0023, 0.0002] (no longer suggested)
- SI|two_strikes|opp down: [+0.0166, 0.0063] → [+0.0064, 0.0002] (no longer suggested)
- SI|two_strikes|opp in: [+0.0220, 0.0061] → [-0.0038, 0.0002] (no longer suggested)
- SI|two_strikes|same down: [+0.0274, 0.0053] → [+0.0071, 0.0002] (no longer suggested)
- SI|two_strikes|same away: [+0.0237, 0.0049] → [+0.0021, 0.0002] (no longer suggested)
- SL|ahead|opp away: [+0.0176, 0.0054] → [+0.0039, 0.0002] (no longer suggested)
- SL|ahead|same up: [+0.0120, 0.0053] → [+0.0007, 0.0001] (no longer suggested)
- SL|ahead|same away: [+0.0144, 0.0036] → [+0.0063, 0.0002] (no longer suggested)
- SL|behind|same away: [+0.0123, 0.0032] → [+0.0061, 0.0002] (no longer suggested)
- SL|even|opp up: [+0.0182, 0.0073] → [+0.0012, 0.0001] (no longer suggested)
- SL|even|opp away: [+0.0151, 0.0066] → [+0.0038, 0.0002] (no longer suggested)
- SL|even|same away: [+0.0148, 0.0048] → [+0.0063, 0.0002] (no longer suggested)
- SL|two_strikes|opp up: [+0.0370, 0.0057] → [+0.0008, 0.0002] (no longer suggested)
- SL|two_strikes|opp away: [+0.0372, 0.0045] → [+0.0037, 0.0002] (no longer suggested)
- SL|two_strikes|same up: [+0.0195, 0.0052] → [+0.0001, 0.0002] (no longer suggested)
- SL|two_strikes|same away: [+0.0136, 0.0031] → [+0.0071, 0.0002] (no longer suggested)

## Job 4 rebuild (Dec 5 night)

**New hash `9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3`**, built at commit 9efa4f6. The parallel
build and the one-at-a-time build give the same hash; the loader test has 0 failures; copied to
`app/engine_v14_bundle.json`. Three changes: the chase bands (and the spot table's zone) use the zone as it was called;
`runs.D` is keyed by the hitter's lineup group (contract 3.4 rev 9); `settings.decided_run_worth` = 0.01 (contract rev 9).
Nothing else changed: the base table, `k`, the pieces, the grade slopes, `Dpa`, `Dinplay`, the win table and the group ratios are the same numbers as before, and every `D[...|any]` cell equals the old `D` cell (checked field by field against the job 3 bundle). The wild-pitch chances moved slightly because the chase-down band now starts at the called bottom edge.

**What was wrong with the chase numbers.** Read beside the job 4 diagnosis (`v14/job4/part1.py`, `v14/job4/per_count.py`,
outputs in `$PITCHIQ_DATA/fits/v14/job4/`):
- *Checked and right:* the outcome mapping from Statcast's `description` (ball / blocked_ball / pitchout → ball,
  foul_tip / swinging_strike_blocked → whiff, bunts out); the count is the one before the pitch (99.96% of walk rows are
  at 3 balls, 99.99% of strikeout rows at 2 strikes, in both levels); the away sign (hit-by-pitches fall on the inside
  half: Single-A 1.2% of pitches there against 0.003% on the away half); the count-group mapping matches the contract;
  the pull (300 pseudo-pitches) moves no rate in a cell with 1,000 or more band pitches by more than 0.019.
- *The defect:* the bands started at the **rulebook** zone (half width 17/24 ft + the ball's radius = 0.829 ft;
  top / bottom = `sz_top` / `sz_bot` ± 0.121). In Single-A the zone **as called** is wider at the sides: half of the
  taken pitches at zone height are still called strikes at 0.90–0.98 ft from the plate's centre (2022–2024, the
  league's robot-umpire years, are widest). In 2022–2024 the 0.83–0.93 ft strip just outside the rulebook edge was
  called a strike on 82–84% of takes. So the first strip of "chase away" was really inside the zone, and it pulled the
  band's ball rate down and its in-play rate up. The top and bottom edges as called sit within about 0.06 ft of the
  rulebook lines; MLB's called side edges are 0.77–0.90 ft.
- *The fix (in `build.py: load_single_a`, `called_edges`):* each of the zone's four edges is measured, per season and
  batter side, as the line where half of the taken pitches are called strikes (a logistic fit, fixed start, on the
  takes near that edge). The chase bands start at those edges; the spot table's zone and its thirds use the same zone.
  The bands' sizes (1 ft beyond the side or top, anywhere below) are unchanged.
- *What still fails the logic check, kept as the data says:* **change-up, chase away, two strikes**: ball ratio 0.914 →
  1.155 (now passes), in-play ratio 1.251 → **1.037** (still above 1). In the new band 21.5% of those change-ups are put in
  play against 20.1% of all change-ups at two strikes (MLB, with its own called zone: 1.20). Hitters protecting the plate
  reach a change-up just off the away edge; those balls in play are weak (in-play adjustment −0.059 runs). Not edited.
- *Two-strike counts are pooled* (0-2, 1-2, 2-2, 3-2), and at 0-2 pitchers throw many waste pitches, so the pooled
  ball ratios are lower than they are at 3-2 (curveball in the dirt: 0.97 at 0-2, 1.12 at 3-2 in Single-A). This is the
  contract's grouping and was not changed; at 3-2 it is **not** what makes the engine like the curveball in the dirt
  (3-2-only ratios make that call slightly *better*, because the miss ratio rises too). See REPORT_job4.md.

### Called-zone edges used for the bands and the spot thirds (ft; side edges from the plate's centre, top / bottom beyond `sz_top` / `sz_bot`)

| Season, batter side | inside | away | top | bottom | takes measured (away / top) |
|---|---|---|---|---|---|
| 2021|L | 0.848 | 0.903 | +0.156 | +0.100 | 5,768 / 2,054 |
| 2021|R | 0.892 | 0.901 | +0.148 | +0.100 | 9,254 / 3,677 |
| 2022|L | 0.913 | 0.977 | +0.185 | +0.127 | 4,582 / 1,671 |
| 2022|R | 0.948 | 0.967 | +0.157 | +0.131 | 10,305 / 3,865 |
| 2023|L | 0.909 | 0.955 | +0.165 | +0.134 | 5,904 / 2,238 |
| 2023|R | 0.936 | 0.957 | +0.156 | +0.131 | 9,161 / 3,791 |
| 2024|L | 0.923 | 0.938 | +0.156 | +0.132 | 7,473 / 2,558 |
| 2024|R | 0.929 | 0.951 | +0.136 | +0.128 | 9,259 / 3,692 |
| 2025|L | 0.885 | 0.909 | +0.175 | +0.129 | 6,250 / 2,388 |
| 2025|R | 0.904 | 0.938 | +0.146 | +0.125 | 10,574 / 3,983 |

Before: inside and away 0.829 (17/24 ft + the ball's radius), top and bottom +0.121 for every season and side.

### Chase ratios, old → new (every cell changed). Logic check: ball ratio above 1 and in-play ratio below 1

| Kind | Intent | Count group | Band pitches (new bands) | ball | hbp | called | whiff | foul | inplay | check |
|---|---|---|---|---|---|---|---|---|---|---|
| Fastball | chase_up | first | 13,584 | 1.566 → 1.671 | 0.016 → 0.045 | 0.223 → 0.175 | 1.751 → 1.626 | 0.777 → 0.685 | 0.391 → 0.334 | ok |
| Fastball | chase_up | ahead | 5,033 | 1.311 → 1.419 | 0.041 → 0.081 | 0.129 → 0.094 | 1.893 → 1.798 | 0.937 → 0.846 | 0.448 → 0.413 | ok |
| Fastball | chase_up | even | 4,379 | 1.365 → 1.496 | 0.003 → 0.005 | 0.157 → 0.145 | 1.849 → 1.719 | 0.901 → 0.825 | 0.434 → 0.377 | ok |
| Fastball | chase_up | behind | 15,395 | 1.572 → 1.690 | 0.034 → 0.098 | 0.256 → 0.200 | 1.729 → 1.618 | 0.786 → 0.724 | 0.413 → 0.359 | ok |
| Fastball | chase_up | two_strikes | 16,342 | 1.016 → 1.134 | 0.060 → 0.106 | 0.086 → 0.068 | 1.925 → 1.849 | 1.044 → 0.969 | 0.572 → 0.530 | ok |
| Fastball | chase_down | first | 11,630 | 1.987 → 2.002 | 0.000 → 0.000 | 0.171 → 0.168 | 0.750 → 0.750 | 0.318 → 0.304 | 0.364 → 0.338 | ok |
| Fastball | chase_down | ahead | 4,282 | 1.952 → 1.976 | 0.000 → 0.000 | 0.192 → 0.181 | 0.854 → 0.859 | 0.349 → 0.332 | 0.436 → 0.407 | ok |
| Fastball | chase_down | even | 3,643 | 2.051 → 2.085 | 0.000 → 0.000 | 0.217 → 0.198 | 0.780 → 0.778 | 0.392 → 0.374 | 0.452 → 0.425 | ok |
| Fastball | chase_down | behind | 13,486 | 2.068 → 2.094 | 0.000 → 0.000 | 0.206 → 0.199 | 0.793 → 0.792 | 0.368 → 0.347 | 0.441 → 0.416 | ok |
| Fastball | chase_down | two_strikes | 8,105 | 1.871 → 1.906 | 0.000 → 0.000 | 0.220 → 0.223 | 0.875 → 0.872 | 0.481 → 0.459 | 0.581 → 0.552 | ok |
| Fastball | chase_away | first | 11,451 | 1.653 → 1.980 | 0.000 → 0.000 | 0.792 → 0.377 | 0.641 → 0.536 | 0.385 → 0.278 | 0.281 → 0.198 | ok |
| Fastball | chase_away | ahead | 4,257 | 1.640 → 1.993 | 0.000 → 0.000 | 0.989 → 0.445 | 0.750 → 0.640 | 0.489 → 0.380 | 0.380 → 0.255 | ok |
| Fastball | chase_away | even | 3,746 | 1.721 → 2.087 | 0.000 → 0.000 | 1.022 → 0.493 | 0.782 → 0.677 | 0.503 → 0.373 | 0.390 → 0.291 | ok |
| Fastball | chase_away | behind | 12,848 | 1.734 → 2.108 | 0.000 → 0.000 | 0.878 → 0.429 | 0.750 → 0.618 | 0.449 → 0.346 | 0.349 → 0.240 | ok |
| Fastball | chase_away | two_strikes | 10,459 | 1.492 → 1.843 | 0.013 → 0.015 | 1.139 → 0.450 | 0.917 → 0.841 | 0.725 → 0.593 | 0.592 → 0.449 | ok |
| Curveball | chase_up | first | 1,329 | 1.745 → 1.798 | 0.000 → 0.007 | 0.279 → 0.219 | 0.307 → 0.263 | 0.383 → 0.358 | 0.276 → 0.244 | ok |
| Curveball | chase_up | ahead | 578 | 1.823 → 1.882 | 0.000 → 0.013 | 0.447 → 0.334 | 0.339 → 0.326 | 0.375 → 0.365 | 0.233 → 0.208 | ok |
| Curveball | chase_up | even | 478 | 1.895 → 1.968 | 0.000 → 0.013 | 0.344 → 0.244 | 0.262 → 0.220 | 0.321 → 0.301 | 0.286 → 0.238 | ok |
| Curveball | chase_up | behind | 616 | 1.914 → 1.984 | 0.000 → 0.201 | 0.311 → 0.204 | 0.265 → 0.264 | 0.367 → 0.344 | 0.220 → 0.214 | ok |
| Curveball | chase_up | two_strikes | 1,292 | 1.867 → 1.944 | 0.000 → 0.005 | 0.503 → 0.365 | 0.337 → 0.291 | 0.570 → 0.534 | 0.466 → 0.441 | ok |
| Curveball | chase_down | first | 2,700 | 1.366 → 1.386 | 0.000 → 0.000 | 0.114 → 0.112 | 2.624 → 2.586 | 0.987 → 0.922 | 0.601 → 0.555 | ok |
| Curveball | chase_down | ahead | 1,945 | 1.118 → 1.160 | 0.000 → 0.000 | 0.111 → 0.105 | 2.194 → 2.157 | 0.974 → 0.912 | 0.608 → 0.564 | ok |
| Curveball | chase_down | even | 1,345 | 1.182 → 1.203 | 0.000 → 0.000 | 0.103 → 0.102 | 2.209 → 2.172 | 0.924 → 0.894 | 0.582 → 0.573 | ok |
| Curveball | chase_down | behind | 1,556 | 1.276 → 1.311 | 0.000 → 0.000 | 0.098 → 0.095 | 2.424 → 2.379 | 1.082 → 1.036 | 0.669 → 0.606 | ok |
| Curveball | chase_down | two_strikes | 5,390 | 1.013 → 1.045 | 0.000 → 0.000 | 0.061 → 0.060 | 1.929 → 1.907 | 0.886 → 0.865 | 0.605 → 0.579 | ok |
| Curveball | chase_away | first | 1,496 | 1.393 → 1.659 | 0.000 → 0.000 | 0.626 → 0.289 | 0.769 → 0.674 | 0.634 → 0.442 | 0.480 → 0.392 | ok |
| Curveball | chase_away | ahead | 927 | 1.384 → 1.633 | 0.000 → 0.000 | 0.751 → 0.327 | 0.881 → 0.795 | 0.536 → 0.438 | 0.599 → 0.512 | ok |
| Curveball | chase_away | even | 632 | 1.375 → 1.683 | 0.000 → 0.000 | 0.843 → 0.347 | 0.799 → 0.703 | 0.584 → 0.435 | 0.582 → 0.463 | ok |
| Curveball | chase_away | behind | 784 | 1.481 → 1.752 | 0.000 → 0.000 | 0.616 → 0.301 | 0.774 → 0.712 | 0.477 → 0.371 | 0.658 → 0.483 | ok |
| Curveball | chase_away | two_strikes | 2,197 | 1.311 → 1.602 | 0.000 → 0.000 | 1.100 → 0.414 | 0.770 → 0.734 | 0.626 → 0.502 | 0.913 → 0.742 | ok |
| Slider | chase_up | first | 2,326 | 1.863 → 1.946 | 0.006 → 0.005 | 0.334 → 0.240 | 0.333 → 0.308 | 0.457 → 0.369 | 0.173 → 0.156 | ok |
| Slider | chase_up | ahead | 1,001 | 1.874 → 1.970 | 0.012 → 0.012 | 0.375 → 0.258 | 0.435 → 0.408 | 0.551 → 0.455 | 0.311 → 0.277 | ok |
| Slider | chase_up | even | 954 | 1.945 → 2.037 | 0.172 → 0.171 | 0.381 → 0.307 | 0.538 → 0.501 | 0.506 → 0.428 | 0.268 → 0.226 | ok |
| Slider | chase_up | behind | 1,353 | 2.089 → 2.174 | 0.011 → 0.010 | 0.332 → 0.249 | 0.338 → 0.303 | 0.463 → 0.410 | 0.249 → 0.237 | ok |
| Slider | chase_up | two_strikes | 2,288 | 1.665 → 1.773 | 0.069 → 0.067 | 0.519 → 0.389 | 0.712 → 0.679 | 0.772 → 0.708 | 0.450 → 0.383 | ok |
| Slider | chase_down | first | 5,871 | 1.390 → 1.413 | 0.000 → 0.000 | 0.155 → 0.148 | 2.073 → 2.057 | 0.610 → 0.568 | 0.421 → 0.385 | ok |
| Slider | chase_down | ahead | 4,398 | 1.234 → 1.259 | 0.000 → 0.000 | 0.123 → 0.117 | 1.711 → 1.731 | 0.733 → 0.688 | 0.533 → 0.484 | ok |
| Slider | chase_down | even | 3,097 | 1.278 → 1.300 | 0.000 → 0.000 | 0.124 → 0.120 | 1.772 → 1.796 | 0.664 → 0.625 | 0.575 → 0.532 | ok |
| Slider | chase_down | behind | 4,076 | 1.404 → 1.419 | 0.000 → 0.000 | 0.140 → 0.135 | 1.871 → 1.903 | 0.651 → 0.610 | 0.530 → 0.482 | ok |
| Slider | chase_down | two_strikes | 10,628 | 1.109 → 1.141 | 0.000 → 0.000 | 0.073 → 0.072 | 1.615 → 1.624 | 0.783 → 0.742 | 0.659 → 0.628 | ok |
| Slider | chase_away | first | 3,922 | 1.418 → 1.698 | 0.000 → 0.000 | 0.654 → 0.311 | 0.974 → 0.909 | 0.501 → 0.363 | 0.464 → 0.319 | ok |
| Slider | chase_away | ahead | 2,512 | 1.315 → 1.601 | 0.000 → 0.000 | 0.888 → 0.383 | 0.994 → 0.976 | 0.621 → 0.465 | 0.609 → 0.453 | ok |
| Slider | chase_away | even | 1,808 | 1.413 → 1.701 | 0.000 → 0.000 | 0.769 → 0.352 | 1.015 → 0.981 | 0.596 → 0.479 | 0.590 → 0.412 | ok |
| Slider | chase_away | behind | 2,412 | 1.484 → 1.805 | 0.000 → 0.000 | 0.689 → 0.368 | 0.994 → 0.942 | 0.536 → 0.384 | 0.517 → 0.326 | ok |
| Slider | chase_away | two_strikes | 6,136 | 1.177 → 1.447 | 0.000 → 0.000 | 1.001 → 0.384 | 0.969 → 0.941 | 0.783 → 0.661 | 0.938 → 0.764 | ok |
| Change-Up | chase_up | first | 986 | 1.642 → 1.735 | 0.025 → 0.048 | 0.495 → 0.352 | 0.323 → 0.299 | 0.609 → 0.533 | 0.412 → 0.364 | ok |
| Change-Up | chase_up | ahead | 449 | 1.512 → 1.619 | 0.030 → 0.055 | 0.876 → 0.575 | 0.537 → 0.490 | 0.685 → 0.636 | 0.452 → 0.420 | ok |
| Change-Up | chase_up | even | 430 | 1.670 → 1.754 | 0.035 → 0.066 | 0.774 → 0.667 | 0.429 → 0.396 | 0.652 → 0.601 | 0.432 → 0.363 | ok |
| Change-Up | chase_up | behind | 642 | 1.839 → 1.957 | 0.028 → 0.052 | 0.535 → 0.416 | 0.379 → 0.320 | 0.502 → 0.446 | 0.446 → 0.373 | ok |
| Change-Up | chase_up | two_strikes | 886 | 1.455 → 1.564 | 0.180 → 0.352 | 1.031 → 0.813 | 0.615 → 0.599 | 0.867 → 0.790 | 0.635 → 0.549 | ok |
| Change-Up | chase_down | first | 5,356 | 1.416 → 1.432 | 0.000 → 0.000 | 0.133 → 0.134 | 1.582 → 1.546 | 0.551 → 0.542 | 0.401 → 0.384 | ok |
| Change-Up | chase_down | ahead | 4,717 | 1.328 → 1.354 | 0.000 → 0.000 | 0.129 → 0.137 | 1.410 → 1.385 | 0.667 → 0.642 | 0.473 → 0.447 | ok |
| Change-Up | chase_down | even | 3,310 | 1.317 → 1.340 | 0.000 → 0.000 | 0.174 → 0.170 | 1.548 → 1.529 | 0.610 → 0.593 | 0.444 → 0.426 | ok |
| Change-Up | chase_down | behind | 3,449 | 1.365 → 1.404 | 0.000 → 0.000 | 0.146 → 0.138 | 1.705 → 1.654 | 0.576 → 0.561 | 0.435 → 0.413 | ok |
| Change-Up | chase_down | two_strikes | 9,105 | 1.306 → 1.339 | 0.000 → 0.000 | 0.092 → 0.094 | 1.419 → 1.395 | 0.664 → 0.636 | 0.521 → 0.504 | ok |
| Change-Up | chase_away | first | 3,072 | 1.316 → 1.571 | 0.000 → 0.000 | 0.719 → 0.351 | 0.825 → 0.716 | 0.643 → 0.522 | 0.720 → 0.527 | ok |
| Change-Up | chase_away | ahead | 2,129 | 1.152 → 1.411 | 0.000 → 0.000 | 0.918 → 0.489 | 0.956 → 0.844 | 0.764 → 0.635 | 0.908 → 0.670 | ok |
| Change-Up | chase_away | even | 1,468 | 1.245 → 1.498 | 0.000 → 0.000 | 0.781 → 0.364 | 0.742 → 0.646 | 0.811 → 0.679 | 0.981 → 0.803 | ok |
| Change-Up | chase_away | behind | 1,654 | 1.445 → 1.746 | 0.000 → 0.000 | 0.793 → 0.392 | 0.727 → 0.642 | 0.626 → 0.496 | 0.705 → 0.528 | ok |
| Change-Up | chase_away | two_strikes | 3,739 | 0.914 → 1.155 | 0.000 → 0.000 | 0.900 → 0.419 | 0.970 → 0.906 | 0.983 → 0.879 | 1.251 → 1.037 | **fails** |
| other | chase_up | first | 49 | 1.234 → 1.325 | 0.000 → 0.000 | 0.276 → 0.240 | 2.172 → 1.894 | 1.701 → 1.464 | 1.090 → 0.913 | ok |
| other | chase_up | ahead | 25 | 1.359 → 1.451 | 0.000 → 0.000 | 0.618 → 0.552 | 0.830 → 0.727 | 0.777 → 0.678 | 0.541 → 0.466 | ok |
| other | chase_up | even | 15 | 1.635 → 1.762 | 0.000 → 0.000 | 0.792 → 0.653 | 0.556 → 0.491 | 0.670 → 0.575 | 0.515 → 0.456 | ok |
| other | chase_up | behind | 56 | 1.346 → 1.436 | 0.000 → 0.000 | 0.423 → 0.357 | 0.856 → 0.729 | 0.796 → 0.727 | 0.850 → 0.752 | ok |
| other | chase_up | two_strikes | 42 | 1.613 → 1.731 | 0.000 → 0.000 | 1.288 → 1.115 | 0.511 → 0.457 | 0.647 → 0.565 | 0.523 → 0.456 | ok |
| other | chase_down | first | 38 | 1.128 → 1.202 | 0.000 → 0.000 | 0.040 → 0.037 | 6.244 → 5.672 | 1.359 → 1.275 | 0.651 → 0.532 | ok |
| other | chase_down | ahead | 27 | 1.221 → 1.296 | 0.000 → 0.000 | 0.104 → 0.099 | 2.356 → 2.146 | 0.580 → 0.552 | 0.304 → 0.264 | ok |
| other | chase_down | even | 28 | 1.446 → 1.545 | 0.000 → 0.000 | 0.126 → 0.119 | 1.698 → 1.541 | 0.498 → 0.472 | 0.318 → 0.281 | ok |
| other | chase_down | behind | 51 | 1.164 → 1.253 | 0.000 → 0.000 | 0.076 → 0.072 | 2.799 → 2.489 | 0.593 → 0.563 | 0.540 → 0.482 | ok |
| other | chase_down | two_strikes | 103 | 1.391 → 1.489 | 0.000 → 0.000 | 0.264 → 0.251 | 1.536 → 1.403 | 0.445 → 0.422 | 0.295 → 0.259 | ok |
| other | chase_away | first | 42 | 1.230 → 1.417 | 0.000 → 0.000 | 0.402 → 0.192 | 1.615 → 1.348 | 1.423 → 1.475 | 1.132 → 0.768 | ok |
| other | chase_away | ahead | 25 | 1.353 → 1.546 | 0.000 → 0.000 | 0.850 → 0.436 | 0.663 → 0.558 | 0.604 → 0.621 | 0.660 → 0.437 | ok |
| other | chase_away | even | 16 | 1.617 → 1.884 | 0.000 → 0.000 | 1.145 → 0.575 | 0.439 → 0.367 | 0.506 → 0.525 | 0.622 → 0.393 | ok |
| other | chase_away | behind | 48 | 1.369 → 1.562 | 0.000 → 0.000 | 0.524 → 0.251 | 0.709 → 0.593 | 0.596 → 0.610 | 0.935 → 0.616 | ok |
| other | chase_away | two_strikes | 49 | 1.588 → 1.841 | 0.000 → 0.000 | 1.614 → 0.822 | 0.483 → 0.384 | 0.491 → 0.499 | 0.680 → 0.457 | ok |

Cells failing the logic check after the fix: 1: Change-Up chase_away two_strikes.

### In-play adjustment (runs), wild-pitch chance, old → new

| Kind | chase_up | chase_down | chase_away | wp |
|---|---|---|---|---|
| Fastball | -0.0341 → -0.0394 | -0.0144 → -0.0199 | -0.0334 → -0.0402 | 0.0189 → 0.0190 |
| Curveball | -0.0051 → -0.0030 | -0.0191 → -0.0181 | -0.0494 → -0.0516 | 0.0264 → 0.0268 |
| Slider | -0.0791 → -0.0675 | -0.0252 → -0.0284 | -0.0516 → -0.0692 | 0.0216 → 0.0221 |
| Change-Up | -0.0277 → -0.0102 | -0.0344 → -0.0355 | -0.0589 → -0.0572 | 0.0253 → 0.0255 |
| other | -0.0591 → -0.0451 | -0.1779 → -0.2325 | -0.0425 → +0.0193 | 0.0216 → 0.0219 |

### Spot table
All 240 gains moved a little (zone pitches and thirds now come from the called zone). Largest change in a gain: 0.0120 runs. Spots that crossed the 'more than 0.010 runs and 2 SE' line: 16
- CB|ahead|opp in: [+0.0226, 0.0088] → [+0.0156, 0.0086] (no longer suggested)
- CB|behind|opp up: [+0.0143, 0.0071] → [+0.0093, 0.0068] (no longer suggested)
- CB|two_strikes|same up: [+0.0155, 0.0084] → [+0.0194, 0.0079] (now suggested)
- CB|two_strikes|same down: [+0.0119, 0.0056] → [+0.0093, 0.0051] (no longer suggested)
- CH|ahead|same down: [+0.0152, 0.0073] → [+0.0136, 0.0069] (no longer suggested)
- CH|first|opp in: [+0.0112, 0.0041] → [+0.0085, 0.0039] (no longer suggested)
- CH|first|same away: [+0.0126, 0.0066] → [+0.0173, 0.0061] (now suggested)
- FB|behind|same up: [+0.0103, 0.0023] → [+0.0094, 0.0022] (no longer suggested)
- FC|ahead|same up: [+0.0240, 0.0113] → [+0.0199, 0.0109] (no longer suggested)
- FC|behind|opp away: [+0.0207, 0.0071] → [+0.0088, 0.0067] (no longer suggested)
- FC|two_strikes|same down: [+0.0157, 0.0079] → [+0.0157, 0.0073] (now suggested)
- FC|two_strikes|same away: [+0.0089, 0.0068] → [+0.0153, 0.0064] (now suggested)
- SI|even|opp up: [+0.0145, 0.0083] → [+0.0179, 0.0075] (now suggested)
- SI|even|opp away: [+0.0099, 0.0070] → [+0.0145, 0.0065] (now suggested)
- SI|two_strikes|opp away: [+0.0102, 0.0050] → [+0.0093, 0.0048] (no longer suggested)
- SL|first|opp up: [+0.0101, 0.0039] → [+0.0070, 0.0037] (no longer suggested)

### `runs.D` by the hitter's lineup group (Part 2)

Pitch rows by the hitter's group: top 405,885, heart 564,661, bottom 836,867, any 22,326 (`any` = no lineup spot; those rows count only in the `any` cells). Each group cell = (its PAs × its own run chances + 50 × `D[count|outs|bases|any]`) ÷ (its PAs + 50). Effective size of a group cell = its distinct PAs:
- top: median 453 PAs, smallest 24, 16 cells under 100
- heart: median 932 PAs, smallest 70, 2 cells under 100
- bottom: median 1,383 PAs, smallest 82, 1 cells under 100

19 of 1152 cells have under 100 PAs (none of the `any` cells):

| Cell | PAs | pitches |
|---|---|---|
| `3-0|0|101|top` | 24 | 24 |
| `3-2|0|101|top` | 35 | 43 |
| `3-1|0|101|top` | 39 | 39 |
| `2-2|0|101|top` | 45 | 54 |
| `3-0|1|101|top` | 51 | 51 |
| `0-2|0|011|top` | 54 | 60 |
| `0-2|0|101|top` | 55 | 65 |
| `1-2|0|101|top` | 62 | 79 |
| `3-0|0|111|top` | 64 | 64 |
| `3-2|1|101|top` | 68 | 86 |
| `3-0|0|011|top` | 69 | 69 |
| `0-2|0|001|heart` | 70 | 85 |
| `2-0|0|101|top` | 71 | 71 |
| `2-1|0|101|top` | 71 | 71 |
| `3-0|2|101|top` | 76 | 76 |
| `3-1|1|101|top` | 77 | 77 |
| `3-0|0|101|heart` | 81 | 81 |
| `0-2|0|001|top` | 82 | 101 |
| `3-0|0|101|bottom` | 82 | 82 |

Expected runs in the rest of the half from `D`, a few cells, by group (any / top / heart / bottom):

- `0-0|0|000`: 0.727 / 0.811 / 0.648 / 0.715
- `1-1|0|000`: 0.706 / 0.780 / 0.638 / 0.696
- `3-1|1|010`: 1.114 / 1.268 / 1.100 / 1.090
- `3-2|2|111`: 1.172 / 1.160 / 1.385 / 1.088

These mostly measure who bats *after* the hitter (a heart hitter leading off an inning has the bottom of the order behind him), the same way `Dpa`'s groups do. That is the contract's definition and it is kept; see REPORT_job4.md.


### Commands and output
```
python tests_guard_2026.py                      # 0 failures (start of job 4)
python -m v14.bundle.build                      # Part B start (pool_map, up to 22 workers); code 9efa4f6...
  ... no player id in the bundle: checked against 75913 HS and Single-A ids: OK
  ... hash 9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3; 23 s
python -m v14.bundle.build --serial             # hash 9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3; 43 s
python -m v14.bundle.test_bundle                # 0 failures (D now 1,152 cells; decided_run_worth 0.01)
python -m v14.bundle.fixtures_job3              # test 8's fixtures rebuilt on the new bundle
node app/engine_v14_bench_build.js              # bench page holds the new engine and bundle
```

## Bundle rebuild (job 3, Part 0, Dec 5 night)

Two fixes from job 3's prompt (version 4), code commit `c50af07` (build.py only), then the same build in parallel and one
task at a time. **New hash `4b3248c25b00b708707c22a8a3e6b332ac7b993c31feab8d56b6dcb6b93752e4`** (both runs; 215,234
bytes); loader test 0 failures; copied to `app/engine_v14_bundle.json`. Nothing else in the bundle moved (B1 A sha256,
cross-fitted chances and betas are the same as above).

1. **B3 noise term** is now the E-weighted mean of (1 − p)/E, p = the base table's chance of that outcome for his
   pitches, E-weighted (Σp² / Σp per pitcher-season); it was 1/E. Old → new g:

   | Kind | g_ball old → new | g_miss old → new |
   |---|---|---|
   | Fastball | 0.0116 → 0.0697 | 0.147 → 0.1634 |
   | Curveball | 0 → 0.0859 | 0.080 → 0.1671 |
   | Slider | 0 → 0.0977 | 0 → 0.1763 |
   | Change-Up | 0 → 0.0932 | 0 → 0.1607 |
   | other (all kinds) | 0.0266 → 0.0647 | 0.132 → 0.1451 |

   **No kind's spread is 0 after the fix, so no kind uses the all-kinds value** (only "other", as before). Unfloored
   spreads, ball / whiff: Fastball 0.0195 / 0.1068, Curveball 0.0295 / 0.1117, Slider 0.0382 / 0.1244, Change-Up
   0.0348 / 0.1033, all kinds 0.0168 / 0.0843.
2. **Power groups (contract 2.1a rev 8)**: share of balls in play that went for extra bases (2B, 3B, HR in `hs_pa`
   results; the same in-play set as `Dinplay`: in play, no bunts, 2022–2023). Top 0.0853 (5,844 of 68,537), **heart
   0.0973** (9,344 of 95,994), **bottom 0.0702** (8,957 of 127,605). So **`power_high` = heart, `power_low` = bottom**
   (was top / bottom). The other four names are unchanged (contact and eye: top high, bottom low).

Logs: `$PITCHIQ_DATA/fits/v14/bundle_build_job3.log`, `bundle_build_serial_job3.log`.

## 2. Part B, one line each

- **B1, base table and pull strength.** Model A on 1,863,724 HS pitches (2022: 923,681; 2023: 940,043), 12 counts × 5
  kinds. k = ball 200, hbp 500, called 200, whiff 100, **foul 500**, in play 100. Job 1 had foul 200; the rest match.
  Foul's fit is almost flat between the two: the loss at 500 is 742,981.5 against 743,070.9 at 200, a 0.01% difference.
- **B2, pieces 2 and 4.** Fitted together on both seasons: `p2_ball` = −0.3752 (job 1: −0.379 and −0.381), `p4_whiff`
  = +0.2679 (job 1: +0.272 and +0.266). As typical shifts that is 2.56 points fewer balls and 2.38 points more misses
  (job 1: about 2.6 and 2.5). Same sign, well within half the size: the stop rule did not fire. `strike_rate`:
  Fastball 0.591, Curveball 0.534, Slider 0.552, Change-Up 0.546, other 0.473.
- **B3, grade slopes (no cutoff).** Every pitcher-season with at least one pitch of the kind. **g_ball**: Fastball 0.0116,
  Curveball 0, Slider 0, Change-Up 0, other (all kinds) 0.0266. **g_miss**: Fastball 0.147, Curveball 0.080, Slider 0,
  Change-Up 0, other 0.132. **The zero floor was hit five times** (table below). For a typical fastball the strike grade
  moves the ball chance only from 41.3% (grade 1) to 38.8% (grade 10). The confidence grade moves the whiff chance
  from 5.2% to 17.0%.
- **B4, run chances and the win table.** 107,387 half-innings. 3.5% were left out (ended early), and 0.49% are
  walk-offs (205 of the 525 came before the 7th). `D` uses 1,829,739 pitches, `Dpa` 494,122 PA starts and `Dinplay`
  295,299 balls in play. **No cell is under 100 PAs.** Win-table checks all pass: a tied game starts at 0.500 for the
  home team, a 10-run home lead after the 5th is 0.998, and the chance never falls as the lead grows. Expected runs
  come out **lower than `RE_BY_LEVEL['hs']` in 23 of 24 states** (0.73 against 1.07 with 0 outs and the bases empty).
  `hs_games` final scores confirm the table: 0.73 (2022) and 0.76 (2023) runs per half-inning. These showcase games
  score less than whatever `RE_BY_LEVEL['hs']` was built from. Count values match `CV_BY_LEVEL['hs']` within 0.06
  runs (largest gap: 3-0, +0.059).
- **B4b, batting groups.** 1–2 hitters whiff **15% less** than the base table expects, 3–5 hitters 4% less, and 6+
  hitters **9% more**. Ball ratios: top 1.018, heart 0.995, bottom 0.994. Balls in play are worth 0.843 runs (top),
  0.769 (heart) and 0.745 (bottom). So every name goes to top or bottom: `contact_high`, `eye_high` and `power_high` =
  top; `contact_low`, `eye_low` and `power_low` = bottom. Eye low over heart is a near tie (0.994 against 0.995).
- **B5, chase ratios and in-play adjustment (Single-A 2021–2025, 814,988 located pitches).** Chase-down off-speed
  pitches draw 1.4 to 2.6 times the usual whiffs and are rarely called strikes (0.06 to 0.17 times). Chase-up curveballs
  are mostly balls (1.7 to 1.9 times) with few whiffs (0.3 times). **hbp is 0 in 11 of the 15 kind × band pairs**
  (all but fastball chase-up and chase-away, slider chase-up and change-up chase-up), because a pitch landing there
  almost never hits the batter. Every `inplay_adj` is negative: a ball in play from
  a chase band costs fewer runs than the kind's average ball in play (−0.005 to −0.079 runs for the four named kinds;
  "other" goes as low as −0.18, on 12 to 20 balls in play). Run values: Statcast `delta_run_exp`, filled on 100% of
  located rows.
- **B6, wild pitch on chase-down.** Per chase-down pitch with a runner on: Fastball 0.019, Curveball 0.026, Slider 0.022,
  Change-Up 0.025, other 0.022. The MLB file groups SV with curveballs; in the Single-A height mix SV counts as a slider
  (B5's mapping). Only the file's MLB section and `seasons` are kept; the HS section is never read.
- **B7, spot table (349,192 Single-A zone pitches).** 38 of the 60 cells have a best third that clears the spot rule
  (gain over 0.010 runs and over 2 standard errors; median SE 0.006). Some of those are `behind` cells, which the engine
  uses only at 1-0 and 2-1. Worth Drew's eye: **for curveballs "up" wins in 5 cells.** That goes against the "hanging
  curve" idea, and it may be high curves that Single-A hitters take for called strikes. The table measures where the
  pitch landed, not where it was aimed.

### B3 in numbers

| Kind | Pitcher-seasons | Median pitches of the kind | ball: weighted var of O/E | noise (mean 1/E) | spread | g_ball | whiff: weighted var | noise | spread | g_miss |
|---|---|---|---|---|---|---|---|---|---|---|
| Fastball | 25,644 | 48 | 0.0475 | 0.0470 | 0.00054 | 0.0116 | 0.2838 | 0.1970 | 0.0868 | 0.147 |
| Curveball | 22,468 | 9 | 0.1243 | 0.1734 | **0 (−0.049, floored)** | 0 | 0.7349 | 0.7092 | 0.0258 | 0.080 |
| Slider | 11,816 | 4 | 0.2030 | 0.2938 | **0 (−0.091, floored)** | 0 | 0.8807 | 0.8904 | **0 (−0.010, floored)** | 0 |
| Change-Up | 14,507 | 3 | 0.2759 | 0.4373 | **0 (−0.161, floored)** | 0 | 1.2547 | 1.3516 | **0 (−0.097, floored)** | 0 |
| all kinds (→ other) | 25,739 | 66 | 0.0364 | 0.0335 | 0.00284 | 0.0266 | 0.2053 | 0.1359 | 0.0694 | 0.132 |

The weighted mean of O/E is 0.9995 to 1.0006 in every row. Each kind's base table matches its own pitches, as it
should.

What the grades do for a pitcher with no history (each grade alone, the kind's HS outcome mix over all counts):

| Kind | Ball chance at strike grade 1 / 3 / 5.5 / 8 / 10 | Whiff chance at confidence grade 1 / 3 / 5.5 / 8 / 10 |
|---|---|---|
| Fastball | 41.3 / 40.7 / 40.0 / 39.3 / 38.8% | 5.2 / 6.8 / 9.6 / 13.2 / 17.0% |
| Curveball | 45.3% at every grade | 8.0 / 9.2 / 11.1 / 13.2 / 15.2% |
| Slider | 43.8% at every grade | 14.4% at every grade |
| Change-Up | 44.7% at every grade | 14.4% at every grade |
| other | 53.4 / 52.1 / 50.4 / 48.7 / 47.4% | 5.9 / 7.5 / 10.1 / 13.6 / 17.0% |

**Why the floors, as far as I can tell (no extra number was computed and nothing was changed).** The noise term the
prompt names, the E-weighted mean of 1/E, is the sampling noise of a count with no upper limit. A ball count is
limited by the pitches thrown, and its noise is closer to (1 − p)/E. For balls (p about 0.40 to 0.45) that is roughly
55 to 60% of 1/E. So for `ball` the term removes more noise than is there, and the ball spreads (and their floors) come
mostly from it. For whiffs (p about 0.10 to 0.15) the two terms are close, so the slider and change-up whiff floors are
real: most of those pitchers throw only 3 or 4 of the pitch in a season, and the data cannot separate them. Whether to
change the noise term is Drew's call. I followed the prompt as written.

## Fixes I made (technical snags, under Drew's Dec 5 rule)

1. **Loader test, chase ratios.** The test (my own, from 1c80d2a) required every chase ratio to be above 0. The hbp
   ratio is 0 in 55 cells (11 of the 15 kind × band pairs, every count group). A pitch that lands below the zone, above
   it, or away from the batter does not hit him, and the 300-pitch pull goes toward the kind's own band rate, which is
   also 0. The contract asks for `[6 ratios]`, not positive ones, and multiply-then-rescale handles a 0. Fix: the test
   now requires finite ratios ≥ 0. No bundle number changed, and the hash is the same.
2. **`sources.py` crashed on its last console print** (Windows console code page, the "→" character) after
   `SOURCES.md` was already written. I reran it with `PYTHONIOENCODING=utf-8`. Its text was also updated to describe
   the new B3 and to point at section 0c (text only).
3. **Added before the run (section 0c), not after a result:** B3 refits model A, and the build now asserts that its
   table is byte-identical to B1's. It was.

## 3. What Drew should know, what was left open, what I could not check

- **The B3 floors** (above). As built, grade 1 and grade 10 give the same chances for sliders and change-ups, and the
  same ball chance for curveballs. The engine will still run (g = 0 means r = 1).
- **Expected runs are lower than the existing HS table everywhere** (23 of 24 states flagged; up to 0.59 runs lower
  with the bases loaded). The final-score check says the bundle is right for these games. Job 3's tests should not
  expect `RE_BY_LEVEL['hs']` values.
- **The win table has no home-field edge** (tied start = 0.5000), because both teams use the same run chances. That is
  what the prompt asked for ("two average HS teams"); it is within the 0.45–0.60 bar.
- **Group effect example:** 1 out, runner on first: 0.771 expected runs with a 3–5 hitter up against 0.669 with a 6+
  hitter (+0.10), and 0.825 with a 1–2 hitter. One oddity: 0 outs, bases empty, heart up (0.650) is lower than bottom
  up (0.717). My guess, not checked: a heart hitter leads off an inning mostly after the top of the order went down quietly.
  Either way it is the data as it is, and I changed nothing.
- **Runner moving during the PA:** 25% of PAs with a runner on first only, 36% with first and third, 15% with second
  only, 7 to 8% with third, second and third, or loaded.
- Every choice the prompt left open is in sections 0, 0b and 0c, committed before the results they cover.
- **Not checked:** whether chase landing spots match what HS pitchers aim at (the chase and spot tables assume he hits
  the spot); how far Single-A and MLB numbers carry over to HS; whether two players with the same hand ever share an
  id (section 1); whether the 1/E noise term is the one Drew meant (above). Part A was not rerun; its numbers are from
  190f796.

## Commands and output (this run)

```
$ git pull                      # feat/v14-partner, already up to date at 90f8976
$ head -3 docs/SPEC_v14_frozen_standard_2026-12-02.md   -> "revision 9"   (Step 0 done in 74768ef; skipped)
$ head -3 docs/SPEC_v14_output_contract.md               -> "revision 7"
$ export PITCHIQ_DATA='C:\dev\pitchiq-data-final'

$ python tests_guard_2026.py
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures

$ python -m v14.bundle.build            # log: $PITCHIQ_DATA/fits/v14/bundle_build_run2.log
[19:37:53] Part B start (pool_map, up to 22 workers); code d2bc3efd485f088d74ecbe3586361cb19c564efa
SEASON ASSERTION (Single-A Statcast): seasons = [2021, 2022, 2023, 2024, 2025]; rows by season = {2021: 173901, 2022: 181593, 2023: 192847, 2024: 188527, 2025: 189948}; guard_2026.check_rows(game_date): 926816 rows, none 2026+: OK
SEASON ASSERTION (B4 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (B4 hs_pitch): seasons = [2022, 2023]; rows by season = {2022: 937980, 2023: 954505}; guard_2026.check_rows: 1892485 rows, none 2026+: OK
SEASON ASSERTION: seasons loaded = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}; assert set(season) == {2022, 2023}: OK
guard_2026.check_rows: 1863724 rows checked, none from 2026 or later
[19:38:15]   B1B2 done in 20 s
[19:38:15]   B3 done in 1 s
[19:38:15]   B4 done in 13 s
[19:38:15]   B5B6 done in 3 s
[19:38:15]   B7 done in 2 s
SEASON ASSERTION (B4b cache pitches): seasons = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}; guard_2026.check_rows: 1863724 rows, none 2026+: OK
SEASON ASSERTION (B4b hs_pa slots): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
[19:38:17] no player id in the bundle: checked against 75913 HS and Single-A ids: OK
[19:38:17] bundle -> C:\dev\pitchiq-data-final\fits\v14\bundle\bundle_v14.json (215,155 bytes); hash da10cea08fcbc819b685c0d015af8a8220674bd467b635070633870003838308; 23 s
B1 k = {'ball': 200.0, 'hbp': 500.0, 'called': 200.0, 'whiff': 100.0, 'foul': 500.0, 'inplay': 100.0} (job 1: {... 'foul': 200.0 ...})
B1 A sha256 f6a7fdf1fe0954d0bec9c594d89b131da794dedb588f19073d1ce9cef8f7c93b; Bcf sha256 f165a04734aec432021fbf95b504d5d0895a749974926e923b67881b834330e3
B2 beta p2_ball -0.3752315510018903, p4_whiff 0.2679126647121962

$ python -m v14.bundle.build --serial   # every task in one process, one after another; log bundle_build_serial_run2.log
[19:39:01] bundle -> ...\bundle_v14_serial.json (215,155 bytes); hash da10cea08fcbc819b685c0d015af8a8220674bd467b635070633870003838308; 39 s
B1 A sha256 f6a7fdf1fe0954d0bec9c594d89b131da794dedb588f19073d1ce9cef8f7c93b; Bcf sha256 f165a04734aec432021fbf95b504d5d0895a749974926e923b67881b834330e3
B2 beta p2_ball -0.3752315510018903, p4_whiff 0.2679126647121962
-> parallel and one-at-a-time give the same B1 table, the same cross-fitted chances, the same betas and the same hash.

Win-table checks (parts/B.json, B4.win_checks):
  home team at the start of a tied game   0.5000006   (bar 0.45 to 0.60)      pass
  home leading by 10 after the 5th        0.9977482   (bar above 0.99)        pass   (away leading by 10: home 0.0022525)
  never falls as the lead grows           true        (every stored win.E cell) pass

$ python -m v14.bundle.test_bundle      # app/engine_v14_bundle.json; the same result on the $PITCHIQ_DATA copy
  ok   hash recomputed da10cea08fcbc819b685c0d015af8a8220674bd467b635070633870003838308 == stored da10cea08fcbc819b685c0d015af8a8220674bd467b635070633870003838308
  ok   outcome order ['ball', 'hbp', 'called', 'whiff', 'foul', 'inplay']
  ok   top-level fields exactly contract section 5 (extra [], missing [])
  ok   version v14-bundle-1
  ok   code_commit is a commit id (d2bc3efd485f088d74ecbe3586361cb19c564efa)
  ok   fit_seasons {'hs': [2022, 2023], 'pro': {'level': 'A', 'seasons': [2021, 2022, 2023, 2024, 2025]}, 'wp': {'level': 'MLB', 'seasons': [2021, 2022, 2023, 2024, 2025]}}
  ok   kinds in contract order
  ok   count_groups as in the contract
  ok   base: 12 counts x 5 kinds x 6 chances, each summing to 1
  ok   k: 6 positive numbers [200.0, 500.0, 200.0, 100.0, 500.0, 100.0]
  ok   strike_rate: 5 kinds in (0, 1)
  ok   pieces {'p2_ball': -0.3752315510018903, 'p4_whiff': 0.2679126647121962}
  ok   grades: g_ball, g_miss for 5 kinds (>= 0), center 5.5
  ok   chase: 5 kinds x 3 intents x 5 count groups x 6 ratios >= 0 (hbp is 0 where a band cannot hit the batter)
  ok   inplay_adj: 5 kinds x 3 intents
  ok   wp: 5 kinds in [0, 1]
  ok   runs: D, Dpa, Dinplay
  ok   runs.D: 288 cells (count|outs|bases) x 11 chances summing to 1
  ok   runs.Dpa: 96 cells (outs|bases|group) x 11 chances summing to 1
  ok   runs.Dinplay: 96 cells (outs|bases|group) x 11 chances summing to 1
  ok   win: innings 7, extras_runner false, E for innings 1-13 x top/bottom x leads -15..15 in [0, 1]
  ok   groups: ratio for 4 groups (any = all 1) and six group names ['top', 'bottom', 'top', 'bottom', 'top', 'bottom']
  ok   spots: 6 app kinds x 5 count groups x same/opp, each up/down/in/away = [gain, se >= 0]
  ok   settings as in the contract
SEASON ASSERTION (bundle test hs_pa ids): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
  ok   no player id in the bundle (checked 75,913 HS and Single-A ids against every key, string and integer)
0 failures
(The first run of this test, before fix 1, had 1 failure: the chase line.)

Runs-per-half cross-check (read-only, hs_games joined to hs_game_qc, season IN (2022, 2023)):
SEASON ASSERTION: seasons = [2022, 2023]
2022 final runs 39154 games 4483 halves 53629 runs per half 0.73
2023 final runs 40922 games 4472 halves 53758 runs per half 0.761
```

A1, A2 and A3 commands and output are under "Commands and output (Part A)" below, unchanged from 190f796.

---

# History and Part A

## The first Part B run stopped at B3 (Dec 5, 19:26; superseded by the run above)

**What happened.** B3 says: among HS pitchers with **at least 100 pitches of that kind in a season**, measure the spread
of log(O/E) between pitchers. HS showcase pitchers throw few off-speed pitches in a season, so almost nobody qualifies:

| Kind | Pitcher-seasons with 100+ pitches of it | (pitchers with 100+ over both seasons) |
|---|---|---|
| Fastball | 2,527 | 3,716 |
| Curveball | 4 | 21 |
| Slider | **1** | 4 |
| Change-Up | 2 | 2 |
| (all kinds, used for "other") | 5,756 | |

With one slider pitcher there is no spread to measure, so `g_ball["Slider"]` and `g_miss["Slider"]` came out as "not a
number" and the build refused to write the bundle (the canonical JSON forbids it). Curveball (4 pitchers) and
change-up (2) did produce numbers, but a spread from 2 to 4 pitchers means nothing. The prompt says "if anything cannot
be done as written, stop and report. Do not improvise." So I stopped. I did not try another threshold or look at any
g value.

**What did run, without error, in the same build (`python -m v14.bundle.build`, log
`$PITCHIQ_DATA/fits/v14/bundle_build_parallel.log`):** the 2026 guard (0 failures), every season assertion, B1 + B2
(the B2 stop rule did **not** fire: the build got past that check), B4, B4b, B5 + B6, B7. No pre-stated fallback
fired (no zero denominators in B5, no empty `inplay_adj`). Their numbers are not reported here: they belong with the
bundle, and the next run rebuilds them in about a minute. Nothing was written: no bundle, no app copy, no `B.json`.

**What Drew needs to decide (the rest is ready).** Counts only, to help choose; no g was computed at any of these:

| Kind | 20+ pitches | 30+ | 50+ | 100+ (as written) |
|---|---|---|---|---|
| Fastball | 21,555 | 18,504 | 12,199 | 2,527 |
| Curveball | 4,926 | 1,987 | 308 | 4 |
| Slider | 1,156 | 384 | 53 | 1 |
| Change-Up | 490 | 126 | 12 | 2 |

(pitcher-seasons with at least that many pitches of the kind; pooling both seasons per pitcher adds a little:
slider 1,290 / 505 / 98 / 4.)

Options, in my order of preference:
1. **Lower the cut, for example to 20 pitches of the kind in a season.** The method already subtracts each pitcher's
   sampling noise, which is exactly what makes small samples usable; the cut only keeps the noise term from swamping
   the spread. At 20 every kind has hundreds of pitcher-seasons.
2. Keep 100 for fastballs and use the all-kinds values for every other kind (as "other" already does). Simple, but it
   assumes off-speed spreads equal the fastball-dominated all-kinds spread.
3. Pool each pitcher's two seasons (still too thin at 100: slider 4, change-up 2).

Whatever Drew picks is a change made after seeing these counts (not after seeing any g), and the report will say so.

## A1 ruling (Drew, Dec 5)

**Drew changed the fastball-speed bar after he had seen the result.** His ruling (Dec 5, 19:10): the fastball-speed
measure counts only drops of more than 8 mph. His reasons: a shared id would show up as big drops about as often as big
gains, and HS pitchers gain speed between seasons. No pitcher is removed from the data.

Recount from the existing check output (nothing was rerun):
- `A.json`, A1 crossing: `velo_pitchers 2935`, `velo_abs_over_8 102`.
- The A1 detail line in this report (same data, written after the check): `gain > 8 mph 101, drop > 8 mph 1`
  (101 + 1 = 102, matching `A.json`).
- Under the ruling: 1 of 2,935 pitchers dropped more than 8 mph = **0.034%**, under the 3% bar.

Every other A1 measure passed as written (section 1). **So A1 passes under Drew's ruling, A2 passed, and Part B runs.**
The bar in section A below is left as it was written before the check; this section records the change.

## 1. The answers

**A1, one id = one person: FAILED, on one measure out of seven.**
- 3.48% of pitchers seen in both seasons changed their mean fastball velocity by more than 8 mph (102 of 2,935
  pitchers with at least 20 fastball velocities each season). The bar was at most 3%.
- 101 of those 102 threw *harder* in 2023, and only one threw more than 8 mph slower. The average pitcher gained 2.9 mph
  (spread 2.7 mph). The 1st to 99th percentile runs from −3.2 to +9.6 mph; the largest drop was −10.0 and the largest
  gain +15.9. This looks like teenagers getting stronger between seasons, not two people sharing an id. But the bar
  counted changes in both directions and was fixed beforehand, and the prompt says not to tune after a result. So
  this is a fail, and the call is Drew's (section 3).
- Every other A1 measure passed by a wide margin:

| Measure | 2022 | 2023 | Bar |
|---|---|---|---|
| Pitcher ids with two throwing hands | 0 of 12,247 (0%) | 1 of 12,826 (0.008%) | under 1% |
| Hitter ids with both L and R, not marked switch, not both in one game | 0 of 17,939 (0%) | 0 of 19,065 (0%) | under 1% |
| (for information) hitter ids marked switch | 672 | 676 | none |
| (for information) hitter ids with both L and R in one game | 0 | 0 | none |
| Pitcher ids pitching for both teams in one game | 1 of 12,543 (0.008%) | 1 of 13,209 (0.008%) | under 1% |

| Across 2022 → 2023 | Result | Bar |
|---|---|---|
| Throwing hand matches (3,663 pitchers in both seasons) | 100% | at least 97% |
| Batting side matches (6,110 hitters in both seasons) | 99.98% (the same without the S-matches-anything rule) | at least 97% |
| Fastball velocity change over 8 mph (2,935 pitchers) | **3.48%** | **at most 3%: fails** |
| (for information) fielding team appears in both seasons | 18.4% of 3,786 pitchers | no bar |

- These checks catch only gross id mix-ups: two different pitchers share a throwing hand most of the time. They are
  weaker than they look. Exactly zero hitters have both L and R in a season, and pitcher hands match 100% across
  seasons. That suggests hand and side are stored once per player id (from a roster or profile), not written down per
  game, so a hand check can hardly fail even if an id were shared. The velocity check is the only one here that looks
  at what the player actually did.

**A2, at-bats in game order: PASSED, all three tests.**
- Test 1 (inning and half never go backwards across the game): 8,954 of 8,955 games pass (99.99%; bar 99.5%). The one
  failure is game 883869 (2023).
- Test 2 (batting order cycles): 473,139 of 476,521 slot steps are in order (99.29%; bar 97%): 99.26% in 2022 and
  99.32% in 2023. 18 repeats after a caught stealing or pickoff ending were counted as in order. The commonest
  out-of-order step skips one spot (+2: 1,139 steps); then a repeat of the same spot (417) and a step back of one
  (267). Bad steps are spread thinly: 1,301 games have at least one, 14.7% of 2022 games and 14.3% of 2023 games, and
  no event stands out against its size (the top events are simply the biggest ones).
- Test 3 (the parser's own outs check): 306,894 of 309,737 checked PAs agree (99.08%; bar 97%). Failures **do bunch by
  season**: 98.43% agree in 2022 against 99.74% in 2023, and 38% of 2022 games have at least one disagreement against
  8% of 2023 games. Within 2022 they spread across the big WWBA events in proportion to their size (about 35 to 40% of
  each event's games). Most failing games miss only one or two of about 40 checks.

**A3, lineup spots (reported, not a gate):** 98.77% of the 1,863,724 bundle pitches have a lineup spot (98.73% in 2022,
98.80% in 2023), and so do 98.81% of the 505,503 PAs with a result. A side's highest spot is 9 in 18.1% of
games, 10 in 49.4%, 11 or more in 32.4%, 8 or less in 0.07% (none in 0.02%). So the "bottom" group (spot 6 and later)
usually holds five or six hitters.

**2. (First run) Part B did not run then.** It has run since: see the top of this report.

**3. What Drew needs to decide, and what I found that will block the next run**
- **The velocity bar.** The options are: keep it as written (then the data fails, and the V1.4 bundle needs another
  identity check or another source), or make it one-sided (a drop of more than 8 mph; 1 of 2,935 pitchers = 0.03%, which
  would pass), or move the threshold for gains. Changing it after seeing the result is Drew's call, not mine.
- **(Resolved: contract revision 7 restored `spots`.) A conflict that would have stopped B8 anyway.** Contract section 4.3 says the engine reads "the bundle's spot
  table" (pro gain of up / down / in / away by app kind, count group and same or opposite side), and B7 builds it. But
  contract section 5 (the bundle's exact fields, which B8 must follow "exactly") has **no field for it**. Before the
  next run, the contract needs a field (for example `spot: { "<FB|SI|FC|SL|CB|CH>": { "<count group>": { "<same|opp>":
  { "<up|down|in|away>": [gain_runs, se] } } } }`), or B7 has to be dropped. I saw this while reading, before any check
  ran. Under "if this prompt and the contract disagree, stop and report", I would have stopped at B8.
- **A smaller mismatch, which I would have followed the prompt on:** spec section 8 says the runs table pulls thin
  cells with 200 pseudo-pitches, while this prompt (B4) says 50 PAs. They are about the same at roughly 4 pitches per PA,
  but the words differ.
- Choices I made that the prompt left open are all in section 0, committed before the checks. What I could not check:
  whether two players ever share one id when they also share a hand. Nothing in this data can show that apart from
  the velocity check.

## Commands and output (Part A)

Setup: `git pull` (already up to date on `feat/v14-partner`), `PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

Step 0: docs committed in 06bab1d ("docs: V1.4 spec rev 8, contract rev 6, plan rev 8"). Check of the first lines:
```
$ head -3 docs/SPEC_v14_frozen_standard_2026-12-02.md | grep -o "revision 8"
revision 8
$ head -3 docs/SPEC_v14_output_contract.md | grep -o "revision 6"
revision 6
```

The 2026 guard (run first):
```
$ python tests_guard_2026.py
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

The checks (log at `$PITCHIQ_DATA/fits/v14/bundle_checks.log`, full numbers in `$PITCHIQ_DATA/fits/v14/bundle/parts/A.json`):
```
$ python -m v14.bundle.checks
SEASON ASSERTION (A3 cache pitches): seasons = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}: OK
SEASON ASSERTION (A3 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (A1 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (A2 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (A2 hs_game_qc): seasons = [2022, 2023]; rows by season = {2022: 4483, 2023: 4472}; guard_2026.check_rows: 8955 rows, none 2026+: OK
SEASON ASSERTION (A1 hs_pitch fastball velocities): seasons = [2022, 2023]; rows by season = {2022: 640036, 2023: 666710}; guard_2026.check_rows: 1306746 rows, none 2026+: OK
...
[18:50:14] A1 passed: False; A2 passed: True; A3 pitch spot share 0.9877
```

A1 (from A.json):
```
within 2022: pitcher_ids 12543, with_hand 12247, two_hands 0 (0.0), ids_with_B 12, two_fld_teams_one_game 1 (0.0000797),
             hitter_ids_with_side 17939, both_LR 0, marked_switch 672, both_in_one_game 0, unexplained 0 (0.0)
within 2023: pitcher_ids 13209, with_hand 12826, two_hands 1 (0.0000780), ids_with_B 15, two_fld_teams_one_game 1 (0.0000757),
             hitter_ids_with_side 19065, both_LR 0, marked_switch 676, both_in_one_game 0, unexplained 0 (0.0)
crossing:    pitchers 3663, hand_match 1.0; hitters 6110, side_match 0.99984 (strict 0.99984);
             velo_pitchers 2935, change mean +2.888, sd 2.708, |change| > 8: 102 (0.03475);
             percentiles 1% -3.21, 5% -1.34, 25% +1.12, 50% +2.80, 75% +4.59, 95% +7.54, 99% +9.61;
             fld team in both seasons (info) 0.184 of 3786
passed: false
detail (same data, afterwards, for the report only): gain > 8 mph 101, drop > 8 mph 1, min -10.03, max +15.93
```

A2 (from A.json):
```
t1: games 8955, fail 1, pass_share 0.99989, examples ['883869']; by season 2022 0 / 4483, 2023 1 / 4472
t2: steps 476521, in_order 473139, share 0.99290 (2022 0.99261, 2023 0.99319); repeats after CS / pickoff counted in order 18;
    bad step sizes: +2: 1139, 0: 417, -1: 267, +3: 203, -2: 184, -8: 179, -9: 136, +4: 129, -3: 103, -4: 101;
    games with any bad step 1301 (2022 661 / 4483 = 0.147, 2023 640 / 4472 = 0.143)
    first 20 bad steps (game, prev idx -> idx, prev slot -> slot): 531303 26->28 6->8; 531316 29->33 7->7; 531316 37->38 2->4;
    531354 37->38 8->7; 531354 38->39 7->1; 531356 7->8 3->3; 531356 16->17 8->1; 531356 19->20 3->3; 531398 35->44 8->1;
    531458 2->3 3->5; 531458 11->15 9->9; 531460 48->55 3->5; 535946 3->4 4->7; 535946 4->5 7->6; 535946 5->6 6->5;
    535946 6->7 5->8; 535947 43->48 7->9; 535955 3->4 4->11; 535955 4->10 11->6; 535955 11->12 7->5
    top events by games with a bad step: 2022 WWBA 15U 232 / 1273; 2022 WWBA 17U 183 / 1335; 2023 WWBA 16U 178 / 1325;
    2022 WWBA 16U 164 / 1186; 2023 WWBA 15U 163 / 1085; 2023 WWBA 17U 151 / 1179; 2023 WWBA Underclass WC 63 / 338;
    2023 WWBA WC 41 / 236; 2022 WWBA 18U 35 / 236; 2022 WWBA WC 22 / 239
t3: checked 309737, agree 306894, share 0.99082 (2022 0.98425, 2023 0.99739); games with a disagreement 2079
    (2022 1700 / 4483 = 0.379, 2023 379 / 4472 = 0.085)
    first 20 games (checked / agree): 531291 39/37; 531293 38/37; 531294 38/37; 531295 26/25; 531297 49/47; 531298 40/38;
    531302 50/48; 531304 41/40; 531307 40/38; 531308 38/37; 531311 35/32; 531314 41/40; 531321 37/35; 531323 40/38;
    531332 36/33; 531335 38/37; 531337 38/37; 531348 52/51; 531354 38/37; 531355 40/38
    top events: 2022 WWBA 15U 498 / 1273; 2022 WWBA 17U 470 / 1335; 2022 WWBA 16U 455 / 1186; 2023 WWBA 15U 103 / 1085;
    2023 WWBA 17U 99 / 1179; 2022 WWBA 18U 96 / 236; 2022 WWBA WC 90 / 239; 2023 WWBA 16U 87 / 1325;
    2022 PG HS Showdown 40 / 84; 2023 WWBA Underclass WC 39 / 338
passed: true
```

A3 (from A.json):
```
pitches 1863724, with a spot 0.98769 (2022 0.98732, 2023 0.98805); PAs with a result 505503, with a spot 0.98807;
sides 17910, highest spot <= 8: 0.0007, 9: 0.1808, 10: 0.4939, >= 11: 0.3244, none: 0.0002; under 80%: no
```

Not run then (A1 had failed): Part B, the win-table checks and the bundle loader test. They ran later; see the top.

## 0. Choices this prompt leaves open, fixed before any result was looked at

### Games and sources
- **Game set, everywhere (A1, A2, A3, B1–B4b):** HS games with `hs_games.season IN (2022, 2023)`,
  `hs_games.parsed IS NOT NULL` and `hs_game_qc.full_log = 1`. That is the same game set the 2022 / 2023 HS cache
  files were built from (`hitter_data/fit_count_hs.py: hs_games`), so the checks look at exactly the games the bundle
  is built from. Every SQL query joins `hs_games` and filters `season IN (2022, 2023)`; after each load the set of
  seasons is asserted to be exactly {2022, 2023} and printed, and `guard_2026.check_rows` is run.
- B1, B2, B3 and B4b read pitches from the HS cache (`hs_2022.parquet`, `hs_2023.parquet`) through job 1's
  `load_seasons` and `features` (unchanged). B4 and B4b's lineup spots read `hs_pa` / `hs_pitch` by SQL.
- Pro data: Single-A Statcast cache, seasons 2021–2025 (every season there is). MLB wild-pitch rates: the MLB section
  of `fits/v14/wp_by_height_v14.json`, which `hitter_data/v14_wp.py` built from MLB 2021–2025 (its `SEASONS`; that
  script was read, not run).

### A1 (one id = one person)
- Source: `hs_pa` (one row per plate appearance: `pitcher_id`, `throws`, `batter_id`, `bats`, `half`), plus
  `hs_games.home_team / away_team` for the fielding team (home fields in the top half). Blank ids are left out.
  Fastball velocities come from `hs_pitch` (`pitch_type = 'Fastball'`, velocity recorded and between 50 and 100 mph,
  so a typo such as 8 or 870 mph is not read as a different person).
- Pitcher hand: distinct values among `R` and `L`. `B` (532 PAs) is not counted as a hand; how many ids carry it is reported.
- Hitter side: an id "recorded with both L and R" in a season has both `L` and `R` among its `bats` values. Two
  subsets are counted separately and are **not** counted as mix-ups: ids ever marked `S` (switch) that season, and ids
  with both `L` and `R` in one game. The barred measure is the rest (both sides in the season, never `S`, never both in
  one game).
- Two fielding teams in one game: a pitcher id that pitched for both teams of one game (both halves).
- Within-season shares are over the ids seen that season (with a recorded hand / side for the hand measures),
  computed per season; each season must meet the bar.
- Crossing ids: ids seen in both seasons with a recorded hand / side in both. Each id's hand / side in a season = its
  most common value. Match = the same value; for hitters a season value of `S` matches `L` or `R` (a switch hitter is
  often written down by the side he batted from). Fielding team (information only): the id's set of fielding teams
  (`team_key` of the name) in 2022 and in 2023 share at least one team.
- Fastball velocity change: pitchers with at least 20 fastball velocities (as above) in each season; change = mean 2023
  minus mean 2022; the bar counts |change| > 8 mph.

### A2 (at-bats in game order)
- Rows: every `hs_pa` row of the game set, ordered by `idx`.
- Test 1: the key (inning, top = 0 / bottom = 1) never decreases from one row to the next across the game. A game with
  any decrease fails.
- Test 2: per game and batting side, the PAs **with a result**, in `idx` order. A step from one to the next is counted
  when both have a slot. In order = next slot is previous + 1, or previous is the side's highest slot in that game and
  next is 1. Exception (prompt): a repeat of the same slot across a half-inning boundary counts as in order when the
  earlier half ended on a caught stealing or pickoff: the earlier half's last `hs_pa` row has no result, or its text
  contains "caught stealing", "picked off" or "pickoff" (case ignored).
- Test 3: total `outs_agree` / total `outs_checked` over the game set.
- Examples: the first 20 failures of each test, by game id (sorted). Bunching: failure rate by season, and by event
  (`hs_games.event`), with the 10 events with most failures and their game counts.

### A3 (lineup spots)
- Pitches = the cache rows (the pitches the bundle is built from), matched to `hs_pa.slot` by (game, PA index).
  PAs = `hs_pa` rows with a result. Highest spot per (game, batting side) = the largest `slot` of that side's PAs:
  shares at 8 or less, 9, 10, 11 or more.

### B1, B2 (base, pull strength, pieces 2 and 4)
- Data: job 1's `load_seasons()` and `features()` on both seasons together (pooled), unchanged.
- Base = `fit_A` on all pooled pitches (job 1's six types, "missing" included in the fit, as job 1 did); the bundle
  keeps the four named kinds and "other" (type index 1–5).
- k = `fit_k_and_crossfit` on the pooled pitches, unchanged (its folds split the pooled games in half with seed
  20261204 + 2022, as its code does for a data set whose first row is 2022).
- B2: job 1's `piece_x` (fit and scored data = the pooled data), then `fit_beta` on the cross-fitted chances with
  features x2 → ball and x4 → whiff, exactly as `run_all` builds C-all. `strike_rate[kind]` = `piece_x`'s m_t for
  type indices 1–5.
- Stop rule: compared with **each** of job 1's two joint values (split 1: −0.379 / +0.272; split 2: −0.381 / +0.266):
  stop if a sign differs or |new − job 1| > 0.5 × |job 1| for either split.
- Same numbers one at a time: B1 + B2 run once inside a `pool_map` worker and once in the main process; A, k, Bcf
  checksum and both betas must be identical (printed).

### B3 (grade slopes)
- Unit: pitcher-season (pitcher id ≠ 0) with at least 100 pitches of that kind in that season. E = sum of the base
  table's chance (B1's A, pooled) over his pitches of that kind; O = how many had the outcome.
  log(O/E) is computed as log((O + 0.5) / (E + 0.5)) so a pitcher with no whiffs is not infinite.
- Sampling variance of each pitcher's log(O/E) = sum over his pitches of p(1 − p), divided by E², where p is the base
  table's chance (the variance if he were exactly average). Real spread = variance of log(O/E) across pitchers
  (ddof = 1) minus the mean sampling variance, floored at 0 (reported if hit). g = half its square root.
- "other": the all-kinds values = the same computation over each pitcher-season's pitches of every type (all six,
  missing included), pitcher-seasons with at least 100 pitches.
- Grade effects reported per kind for a pitcher with no history, starting from the kind's HS outcome mix over all
  counts (the base table averaged over that kind's pitches): r_ball = exp(−g_ball (grade − 5.5)) for the strike grade
  alone and r_whiff = exp(g_miss (grade − 5.5)) for the confidence grade alone, then rescaled (contract 3.3).

### B4 (run chances, win table)
- Half-innings that count: (a) reached three outs = max over its PAs of `outs_before + outs_on_play` ≥ 3, or its last
  PA has no result with 2 outs before it and the game has a later half (the inning ended on a baserunning out during
  that PA; the parser records `outs_on_play = 0` there); or (b) a walk-off = the game's last half, a bottom half, home
  final runs > away final runs (`hs_games`), and the home team was not ahead at the half's first PA. Walk-offs before
  the 7th are counted separately in the report.
- `D`: `hs_pitch` rows that are pitches (letter B, K, S, F, X or H; runner-only rows `U` and interference `I` are not
  pitches), with count 0–3 / 0–2, outs 0–2, a three-character base state and `runs_rest_inning` recorded. Raw
  distribution = over pitches; cell size for the pull = distinct PAs. `runs_rest_inning` on a pitch row counts runs
  from that pitch on, including runs scored on it.
- `Dpa`: every `hs_pa` row in a counted half (with or without a result: each is the start of a PA), its
  `outs_before`, `bases_before`, `runs_rest_inning`, grouped by its `slot` (1–2 top, 3–5 heart, 6+ bottom). `any` = all
  rows, with or without a slot.
- `Dinplay`: PAs with `in_play = 1` and a result, except bunts (`bip_type = 'bunt'` or result `SH`), because the base
  table's ball-in-play chance has no bunts (the cache leaves bunt PAs out). The PA's last pitch row (highest
  `pitch_no`) gives outs, bases and `runs_rest_inning`.
- Pull: mixed = (n × raw + 50 × target) / (n + 50), n = distinct PAs in the cell; D's target = `Dpa[outs|bases|any]`
  (after Dpa's own any cell, which has no pull); Dpa / Dinplay group cells' target = the same table's any cell. An empty
  cell is the target. Runs are capped into the last bin (10 or more).
- Win table: as `we_tables.py: build`, with every half's run chances = `Dpa[0|000|any]`, the bin "10 or more" taken as
  10 runs, leads clamped to −15…+15 after every step, 13 innings, walk-off the moment home leads in the bottom of the
  7th or later, a tie after the 13th = 0.5. Stored from the fielding team's side: top half → home's chance with
  lead = home minus away; bottom half → away's chance with lead = away minus home.
- Reports: expected runs = mean of each 11-bin distribution (10+ taken as 10). "Runner moving during the PA" = any
  pitch row of the PA whose `bases_before` or `outs_before` differs from the PA's own; by the PA's starting base state.
- Note: spec section 8 says the runs table is pulled with 200 pseudo-pitches; this prompt says 50 PAs (about the same
  at roughly 4 pitches per PA). This job follows the prompt.

### B4b (batting-group ratios)
- Pitches = the cache rows matched to `hs_pa.slot`; E = B1's base chance; O/E per outcome summed over each group's
  pitches, both seasons together. PAs without a slot are in no group.
- `power_*`: each group's mean of its `Dinplay` cell (the pulled numbers that go in the bundle), averaged over (outs,
  bases) states weighted by the share of all counted in-play PAs in each state. Only `top`, `heart`, `bottom` compete
  for the six names.

### B5, B7 (Single-A chase and spot tables)
- Rows: Single-A Statcast 2021–2025 with `plate_x`, `plate_z`, `sz_top`, `sz_bot`, `stand` (L/R), `p_throws`, count
  0–3 / 0–2, `delta_run_exp` recorded where a run value is needed.
- Outcomes: ball / blocked_ball / pitchout → ball; hit_by_pitch → hbp; called_strike → called; swinging_strike /
  swinging_strike_blocked / foul_tip → whiff; foul → foul; hit_into_play → inplay. Left out: bunts (any description
  containing "bunt", and balls in play whose `events` or `des` mention a bunt), intent_ball, automatic_ball,
  automatic_strike (no pitch), and anything else.
- Zone (rulebook: any part of the ball over the plate): |plate_x| ≤ 17/24 ft + 0.121 ft (ball radius) and
  sz_bot − 0.121 ≤ plate_z ≤ sz_top + 0.121. Away for the batter: x_away = plate_x for a right-handed batter,
  −plate_x for a left-handed batter (plate_x is from the catcher's view, first-base side positive).
- chase_down = below the zone (any distance) and horizontally within the zone's width; chase_up = above the zone by at
  most 1 ft and horizontally within the zone's width; chase_away = beyond the zone's away edge by at most 1 ft, with
  height inside the zone. Pitches off the corners diagonally, inside, or farther away are not used.
- Chase ratio denominator = every pitch of that kind and count group that has a location. Pull: band cell rate =
  (outcome count + 300 × the kind's band rate over all counts) / (cell pitches + 300).
- Run values: Statcast's `delta_run_exp` (filled for about 99.6% of Single-A pitches; batting side positive = runs
  allowed). `inplay_adj[kind][intent]`: within each count group, mean run value of the band's balls in play minus that
  of all the kind's balls in play; then averaged over count groups weighted by the band's balls in play in each, so a
  count mix difference is not read as a band effect. Not pulled (the prompt names no pull for it); row counts reported.
- B7: zone pitches; thirds of the zone above (height), lower, inner (x_away < −W/3) and outer (x_away > W/3), with W
  = the zone's half width and the height split in equal thirds of [sz_bot − 0.121, sz_top + 0.121]. Same or opposite
  side: `stand` vs `p_throws` (switch hitters are already one side in Statcast). Standard error of (third mean − all
  zone mean) clustered by game: a sandwich (linearised) estimate summing each game's influence, with the G / (G − 1)
  correction. No pull.

### B6 (wild pitch)
- wp[kind] = sum over the three below-zone height bands of (share of that kind's Single-A chase_down pitches in the
  band) × (MLB "any" rate = wild pitch or passed ball, per pitch with a runner on, in that band and kind). Bands are the
  file's own (`plate_z − sz_bot`: ≤ −1.0, −1.0 to −0.5, −0.5 to 0). Kinds: Fastball → FB, Curveball → CB, Slider → SL,
  Change-Up → CH. The file puts SV with curveballs; in the Single-A height mix SV counts as Slider (the B5 mapping).
  "other" = the four MLB kinds pooled (events / pitches per band) with the all-kinds Single-A chase_down height mix.

### Machine
- `v14_common.pool_map`, `WORKERS` = cores − 2, memory guard 48 GB, one math thread per worker (set before numpy
  loads). The only random draw is job 1's fold split (fixed seed); B7 standard errors are analytic, so no bootstrap seeds.

## 0b. Part B choices added Dec 5 (night), fixed before any Part B result was looked at

Section 0 still holds. These add to it, written while coding Part B (`v14/bundle/build.py`) and committed before it ran.
- **The prompt's rules are contract revision 7.** Its section 5 now has `spots`, so the gap reported in section 3 is
  closed. Key: `"<app kind>|<count group>|<same|opp>"`, with every count group, including `behind` (1-0, 2-0, 2-1, 3-0,
  3-1 together; the engine never uses a spot at 2-0, 3-0 or 3-1).
- **Same numbers one at a time (replaces the B1 + B2-only check in section 0 with a larger one):** the whole build runs
  twice: once with `pool_map` (five tasks in parallel: B1+B2, B3, B4, B5+B6, B7; then B4b in a worker), once with every
  task in one process, one after another. The two bundle hashes must match. B1 (A's and the cross-fitted chances'
  SHA-256 of their bytes, k) and B2 (both betas, full precision) are printed side by side.
- **B2 stop rule** is checked before anything is written. If it fires, the B1/B2 numbers go to `parts/B_stopped.json`
  and no bundle is written.
- **B2, for comparison only:** the typical shift in percentage points computed as job 1 did (`typical_pp`; x2's change =
  its SD over pitches whose pitcher had thrown that type earlier in the game; x4's = 1), at the pooled overall rates.
- **B4 `Dinplay`:** "that PA's last pitch" = its highest `pitch_no` among the pitch rows `D` uses (letters B, K, S, F, X,
  H in a counted half, with a valid count, outs, bases and runs). An in-play PA with no such row is left out (counted
  in the report). If a `Dinplay` `any` cell were empty it would take `Dpa`'s `any` cell (reported if it happens).
  `hs_pa` rows without an inning or half belong to no half and are left out. Runs below 0 (none expected) count as 0.
- **B4 win-table checks:** "a 10-run lead after the 5th" = the home team leading by 10 when the bottom of the 5th ends
  (home's chance); the away team leading by 10 there is reported too. "Never falls as the lead grows" is checked on every
  stored `win.E` cell (the fielding team's side, which the engine reads).
- **B4 group effect:** for every (outs, bases), the expected runs of `Dpa` with `heart` up and with `top` up, minus with
  `bottom` up.
- **B5 rows:** Statcast rows with no `pitch_type` are left out (in HS terms they are "missing", which the bundle leaves
  out), not put in "other". KN, FA, SC, EP, PO, FT and anything else with a type → "other". Chase ratios use every
  located pitch; `inplay_adj` and B7 use pitches whose `delta_run_exp` is filled. The build asserts that home runs have a
  positive mean `delta_run_exp` (batting side positive = runs allowed); if not, it stops.
- **B5 zero denominators:** if an outcome never happens among all pitches of a kind × count group (possible only in thin
  "other" cells), that cell's denominator is pulled the same way as the band (300 pseudo-pitches toward the kind's
  all-pitch rate over all counts), so no ratio is infinite. Every cell where this happens is listed in the report. If a
  kind × intent has no band balls in play with a run value, `inplay_adj` = 0 and it is listed.
- **B6:** the Single-A `chase_down` height mix uses every `chase_down` pitch of that kind (all counts, runners on or not).
  `json.load` has to parse the whole wild-pitch file; the code then keeps only `seasons` and the `MLB` section and drops
  the rest at once. The HS section is never read by any code line.
- **Hash:** `json.dumps(everything but "hash", sort_keys=True, separators=(",", ":"), allow_nan=False)` (Python writes
  floats with `repr`; default ASCII escaping), SHA-256 of its UTF-8 bytes. The file on disk is written with sorted keys
  and an indent of 1; layout does not enter the hash. `code_commit` = `git rev-parse HEAD`; the build refuses to run if
  `v14/bundle`, `v14/job1`, `hitter_data` or `run_tables.py` have uncommitted changes, so `code_commit` is the commit
  that holds the code that built it.
- **No player id:** every key (and each `|`-separated part of a key), string value and whole-number value in the bundle
  is compared with every HS 2022 / 2023 id (cache `pid` / `bid`, `hs_pa` `pitcher_id` / `batter_id`) and every Single-A
  2021–2025 `batter` / `pitcher` / `fielder_2` id. Any match stops the build; the loader test repeats the check.
- **`SOURCES.md`** (`v14/bundle/`): for each bundle field, its source, seasons and row counts, filled in from the build's
  own output after it runs.

## 0c. B3 as replaced by Drew (Dec 5, night), fixed before any B3 result was looked at

Drew removed the 100-pitch cutoff after seeing only how many pitchers qualified at each cutoff (the counts table
above), not any g value or spread. This section replaces the B3 part of section 0; everything else in 0 and 0b holds.
- **Unit:** pitcher-season (pitcher id ≠ 0; id 0 means "not known" in the cache and is not a pitcher) with **at least
  one** pitch of that kind. O = his pitches of the kind with the outcome; E = sum of B1's base chance (model A, pooled
  2022 + 2023) over those pitches. E > 0 always (A is a smoothed table), asserted.
- **Spread:** r = O / E per pitcher-season (a pitcher with O = 0 has r = 0, no adjustment). Weighted mean m = Σ E r / Σ E
  (= Σ O / Σ E). Weighted variance = Σ E (r − m)² / Σ E (the plain weighted form, no small-sample correction: with
  thousands of pitcher-seasons it makes no difference). Noise = Σ E (1 / E) / Σ E = (number of pitcher-seasons) / Σ E,
  as the prompt writes it. Spread = variance − noise; if negative it is set to 0, g = 0, and the report says so.
- **g** = ½ √spread, for `ball` (→ `g_ball`) and `whiff` (→ `g_miss`).
- **"other"** = the all-kinds values: each pitcher-season's pitches of every type (missing included, as before), at least
  one pitch.
- **Grade effects** reported as in section 0 (the kind's HS outcome mix over all counts, one grade at a time).
- **Code check added:** B3 refits model A itself (as before); the build now asserts that its table is byte-identical to
  B1's (SHA-256), so E uses exactly the bundle's base table.

## A. Bars, written before the checks ran (assumptions Drew can change)
- **A1 (gate):** each within-season measure (pitcher ids with two throwing hands; hitter ids with both L and R not
  explained by a switch mark or both sides in one game; pitcher ids for two fielding teams in one game) under 1% of
  ids, in each season; hand or side matches for at least 97% of crossing ids (pitchers and hitters each); at most 3% of
  crossing pitchers (20+ fastball velocities each season) change mean fastball velocity by more than 8 mph. These
  checks catch only gross id mix-ups: two different pitchers share a throwing hand most of the time.
- **A2 (gate):** at least 99.5% of games pass test 1; at least 97% of slot steps in order (test 2); the outs check
  agrees for at least 97% of checked PAs (test 3).
- **A3 (reported, not a gate):** if fewer than 80% of pitches have a lineup spot, the report's first line says so.

## Appendix: every Part B table (generated by `python -m v14.bundle.report_tables` from the bundle and `parts/B.json`)

Outcome order everywhere: ball, hbp, called, whiff, foul, inplay.

### B1 base table (`base`): chances by count and kind

| Count | Kind | ball | hbp | called | whiff | foul | inplay |
|---|---|---|---|---|---|---|---|
| 0-0 | Fastball | 0.432 | 0.009 | 0.214 | 0.074 | 0.127 | 0.144 |
| 0-0 | Curveball | 0.491 | 0.013 | 0.308 | 0.067 | 0.056 | 0.065 |
| 0-0 | Slider | 0.470 | 0.009 | 0.286 | 0.101 | 0.065 | 0.069 |
| 0-0 | Change-Up | 0.482 | 0.006 | 0.205 | 0.111 | 0.095 | 0.101 |
| 0-0 | other | 0.543 | 0.042 | 0.225 | 0.044 | 0.065 | 0.081 |
| 0-1 | Fastball | 0.399 | 0.008 | 0.144 | 0.103 | 0.164 | 0.182 |
| 0-1 | Curveball | 0.470 | 0.014 | 0.204 | 0.107 | 0.093 | 0.113 |
| 0-1 | Slider | 0.464 | 0.009 | 0.183 | 0.143 | 0.096 | 0.105 |
| 0-1 | Change-Up | 0.474 | 0.008 | 0.121 | 0.148 | 0.118 | 0.132 |
| 0-1 | other | 0.581 | 0.019 | 0.101 | 0.117 | 0.053 | 0.129 |
| 0-2 | Fastball | 0.415 | 0.008 | 0.076 | 0.136 | 0.172 | 0.194 |
| 0-2 | Curveball | 0.436 | 0.015 | 0.090 | 0.155 | 0.137 | 0.166 |
| 0-2 | Slider | 0.441 | 0.011 | 0.085 | 0.190 | 0.127 | 0.146 |
| 0-2 | Change-Up | 0.460 | 0.008 | 0.044 | 0.174 | 0.145 | 0.170 |
| 0-2 | other | 0.494 | 0.001 | 0.052 | 0.150 | 0.120 | 0.183 |
| 1-0 | Fastball | 0.404 | 0.008 | 0.193 | 0.081 | 0.143 | 0.172 |
| 1-0 | Curveball | 0.472 | 0.012 | 0.277 | 0.081 | 0.069 | 0.090 |
| 1-0 | Slider | 0.453 | 0.007 | 0.255 | 0.112 | 0.080 | 0.094 |
| 1-0 | Change-Up | 0.455 | 0.009 | 0.176 | 0.125 | 0.113 | 0.121 |
| 1-0 | other | 0.440 | 0.000 | 0.207 | 0.103 | 0.069 | 0.181 |
| 1-1 | Fastball | 0.386 | 0.008 | 0.137 | 0.105 | 0.169 | 0.194 |
| 1-1 | Curveball | 0.453 | 0.012 | 0.212 | 0.107 | 0.098 | 0.118 |
| 1-1 | Slider | 0.430 | 0.010 | 0.191 | 0.143 | 0.106 | 0.120 |
| 1-1 | Change-Up | 0.445 | 0.008 | 0.123 | 0.145 | 0.133 | 0.146 |
| 1-1 | other | 0.553 | 0.011 | 0.136 | 0.070 | 0.072 | 0.158 |
| 1-2 | Fastball | 0.382 | 0.009 | 0.074 | 0.140 | 0.182 | 0.213 |
| 1-2 | Curveball | 0.423 | 0.014 | 0.100 | 0.159 | 0.138 | 0.166 |
| 1-2 | Slider | 0.412 | 0.010 | 0.094 | 0.192 | 0.135 | 0.156 |
| 1-2 | Change-Up | 0.426 | 0.008 | 0.053 | 0.183 | 0.152 | 0.178 |
| 1-2 | other | 0.461 | 0.001 | 0.117 | 0.155 | 0.144 | 0.123 |
| 2-0 | Fastball | 0.404 | 0.008 | 0.226 | 0.077 | 0.129 | 0.156 |
| 2-0 | Curveball | 0.462 | 0.014 | 0.305 | 0.070 | 0.069 | 0.079 |
| 2-0 | Slider | 0.434 | 0.011 | 0.276 | 0.111 | 0.083 | 0.086 |
| 2-0 | Change-Up | 0.422 | 0.007 | 0.227 | 0.117 | 0.120 | 0.106 |
| 2-0 | other | 0.535 | 0.001 | 0.172 | 0.113 | 0.121 | 0.058 |
| 2-1 | Fastball | 0.377 | 0.008 | 0.140 | 0.103 | 0.174 | 0.198 |
| 2-1 | Curveball | 0.441 | 0.013 | 0.217 | 0.105 | 0.101 | 0.123 |
| 2-1 | Slider | 0.419 | 0.009 | 0.196 | 0.128 | 0.123 | 0.125 |
| 2-1 | Change-Up | 0.406 | 0.007 | 0.137 | 0.136 | 0.161 | 0.153 |
| 2-1 | other | 0.460 | 0.020 | 0.149 | 0.106 | 0.112 | 0.153 |
| 2-2 | Fastball | 0.354 | 0.010 | 0.074 | 0.139 | 0.192 | 0.231 |
| 2-2 | Curveball | 0.409 | 0.016 | 0.111 | 0.154 | 0.139 | 0.171 |
| 2-2 | Slider | 0.390 | 0.014 | 0.104 | 0.190 | 0.140 | 0.162 |
| 2-2 | Change-Up | 0.405 | 0.008 | 0.054 | 0.186 | 0.156 | 0.190 |
| 2-2 | other | 0.440 | 0.017 | 0.089 | 0.192 | 0.080 | 0.181 |
| 3-0 | Fastball | 0.438 | 0.007 | 0.442 | 0.025 | 0.040 | 0.050 |
| 3-0 | Curveball | 0.415 | 0.006 | 0.441 | 0.044 | 0.045 | 0.048 |
| 3-0 | Slider | 0.407 | 0.004 | 0.458 | 0.037 | 0.048 | 0.046 |
| 3-0 | Change-Up | 0.413 | 0.010 | 0.465 | 0.031 | 0.043 | 0.037 |
| 3-0 | other | 0.589 | 0.002 | 0.326 | 0.007 | 0.063 | 0.013 |
| 3-1 | Fastball | 0.386 | 0.008 | 0.168 | 0.092 | 0.161 | 0.185 |
| 3-1 | Curveball | 0.367 | 0.014 | 0.260 | 0.103 | 0.129 | 0.126 |
| 3-1 | Slider | 0.398 | 0.007 | 0.236 | 0.109 | 0.124 | 0.125 |
| 3-1 | Change-Up | 0.373 | 0.007 | 0.171 | 0.126 | 0.169 | 0.153 |
| 3-1 | other | 0.330 | 0.002 | 0.203 | 0.103 | 0.200 | 0.163 |
| 3-2 | Fastball | 0.333 | 0.009 | 0.079 | 0.127 | 0.211 | 0.241 |
| 3-2 | Curveball | 0.369 | 0.016 | 0.142 | 0.150 | 0.150 | 0.173 |
| 3-2 | Slider | 0.356 | 0.011 | 0.124 | 0.185 | 0.152 | 0.172 |
| 3-2 | Change-Up | 0.331 | 0.010 | 0.076 | 0.197 | 0.200 | 0.186 |
| 3-2 | other | 0.385 | 0.001 | 0.074 | 0.111 | 0.152 | 0.277 |

### B4 cell sizes (distinct PAs / distinct half-innings); no cell is under 100 PAs

`D` (count | outs | bases): PAs / halves

| Count | Outs | 000 | 100 | 010 | 001 | 110 | 101 | 011 | 111 |
|---|---|---|---|---|---|---|---|---|---|
| 0-0 | 0 | 104,453 / 103,481 | 37,223 / 35,859 | 5,740 / 5,389 | 1,233 / 1,203 | 11,858 / 11,164 | 4,495 / 3,952 | 1,486 / 1,430 | 5,988 / 4,024 |
| 0-0 | 1 | 64,757 / 64,182 | 37,416 / 35,914 | 12,714 / 11,955 | 5,204 / 5,100 | 17,276 / 16,246 | 8,363 / 7,478 | 4,973 / 4,810 | 12,106 / 8,344 |
| 0-0 | 2 | 46,862 / 46,454 | 36,291 / 34,351 | 15,764 / 14,757 | 9,318 / 9,192 | 18,834 / 17,596 | 10,801 / 9,824 | 6,338 / 6,238 | 13,719 / 10,043 |
| 0-1 | 0 | 43,910 / 43,778 | 14,037 / 13,874 | 2,763 / 2,693 | 591 / 583 | 4,529 / 4,440 | 1,481 / 1,426 | 876 / 862 | 2,413 / 2,099 |
| 0-1 | 1 | 28,854 / 28,762 | 14,359 / 14,192 | 5,728 / 5,584 | 2,193 / 2,176 | 6,934 / 6,804 | 2,806 / 2,698 | 2,460 / 2,403 | 4,981 / 4,371 |
| 0-1 | 2 | 20,746 / 20,685 | 13,832 / 13,587 | 7,034 / 6,852 | 4,037 / 4,004 | 7,542 / 7,368 | 3,706 / 3,582 | 3,011 / 2,986 | 5,720 / 5,169 |
| 0-2 | 0 | 18,005 / 17,988 | 5,071 / 5,056 | 1,335 / 1,322 | 257 / 257 | 1,678 / 1,669 | 505 / 496 | 431 / 426 | 910 / 863 |
| 0-2 | 1 | 12,544 / 12,532 | 5,339 / 5,324 | 2,565 / 2,545 | 925 / 922 | 2,806 / 2,787 | 965 / 957 | 1,139 / 1,130 | 2,013 / 1,932 |
| 0-2 | 2 | 8,773 / 8,762 | 5,127 / 5,100 | 3,081 / 3,054 | 1,707 / 1,702 | 2,949 / 2,922 | 1,312 / 1,295 | 1,368 / 1,361 | 2,271 / 2,204 |
| 1-0 | 0 | 45,282 / 45,068 | 14,335 / 14,147 | 4,378 / 4,215 | 881 / 867 | 4,422 / 4,289 | 1,538 / 1,465 | 1,507 / 1,426 | 2,606 / 2,064 |
| 1-0 | 1 | 28,216 / 28,064 | 14,542 / 14,303 | 7,430 / 7,161 | 3,046 / 2,995 | 6,842 / 6,691 | 2,844 / 2,735 | 3,643 / 3,485 | 5,193 / 4,118 |
| 1-0 | 2 | 20,758 / 20,648 | 14,008 / 13,703 | 8,762 / 8,401 | 4,830 / 4,778 | 7,665 / 7,427 | 3,938 / 3,795 | 4,228 / 4,096 | 5,857 / 4,779 |
| 1-1 | 0 | 37,971 / 37,869 | 10,286 / 10,203 | 3,921 / 3,793 | 859 / 846 | 3,316 / 3,260 | 1,048 / 1,007 | 1,322 / 1,283 | 2,087 / 1,784 |
| 1-1 | 1 | 24,330 / 24,266 | 10,553 / 10,459 | 6,338 / 6,176 | 2,611 / 2,580 | 5,339 / 5,256 | 1,886 / 1,841 | 3,210 / 3,102 | 4,134 / 3,599 |
| 1-1 | 2 | 18,015 / 17,957 | 10,311 / 10,177 | 7,456 / 7,233 | 4,092 / 4,051 | 5,860 / 5,754 | 2,704 / 2,647 | 3,773 / 3,687 | 4,828 / 4,270 |
| 1-2 | 0 | 25,143 / 25,098 | 5,831 / 5,818 | 2,700 / 2,677 | 596 / 588 | 2,019 / 2,007 | 580 / 573 | 927 / 909 | 1,260 / 1,169 |
| 1-2 | 1 | 16,944 / 16,923 | 6,219 / 6,197 | 4,310 / 4,257 | 1,709 / 1,696 | 3,304 / 3,272 | 1,040 / 1,032 | 2,202 / 2,164 | 2,667 / 2,508 |
| 1-2 | 2 | 12,397 / 12,376 | 5,936 / 5,887 | 4,970 / 4,901 | 2,780 / 2,765 | 3,571 / 3,535 | 1,457 / 1,447 | 2,686 / 2,663 | 3,108 / 2,939 |
| 2-0 | 0 | 18,068 / 18,014 | 5,201 / 5,166 | 2,434 / 2,399 | 638 / 625 | 1,625 / 1,600 | 531 / 523 | 894 / 851 | 1,035 / 880 |
| 2-0 | 1 | 11,387 / 11,352 | 5,276 / 5,232 | 3,705 / 3,645 | 1,629 / 1,604 | 2,546 / 2,524 | 968 / 956 | 1,913 / 1,862 | 2,102 / 1,802 |
| 2-0 | 2 | 8,507 / 8,490 | 4,972 / 4,924 | 4,102 / 4,034 | 2,459 / 2,434 | 2,980 / 2,936 | 1,344 / 1,326 | 2,188 / 2,130 | 2,306 / 2,036 |
| 2-1 | 0 | 23,187 / 23,126 | 5,620 / 5,594 | 3,081 / 3,027 | 849 / 832 | 1,790 / 1,762 | 547 / 536 | 1,115 / 1,074 | 1,252 / 1,097 |
| 2-1 | 1 | 15,073 / 15,036 | 5,780 / 5,755 | 4,511 / 4,431 | 2,129 / 2,095 | 2,960 / 2,930 | 1,010 / 997 | 2,432 / 2,359 | 2,422 / 2,142 |
| 2-1 | 2 | 11,172 / 11,140 | 5,573 / 5,538 | 5,098 / 5,004 | 3,120 / 3,090 | 3,364 / 3,317 | 1,453 / 1,434 | 2,813 / 2,745 | 2,888 / 2,580 |
| 2-2 | 0 | 21,925 / 21,880 | 4,444 / 4,430 | 2,951 / 2,920 | 863 / 853 | 1,471 / 1,458 | 401 / 398 | 1,060 / 1,023 | 1,083 / 1,003 |
| 2-2 | 1 | 14,639 / 14,615 | 4,768 / 4,749 | 4,193 / 4,132 | 1,948 / 1,927 | 2,599 / 2,576 | 791 / 786 | 2,302 / 2,255 | 2,200 / 2,033 |
| 2-2 | 2 | 10,942 / 10,917 | 4,450 / 4,428 | 4,740 / 4,669 | 2,990 / 2,964 | 2,868 / 2,846 | 1,080 / 1,070 | 2,744 / 2,706 | 2,642 / 2,485 |
| 3-0 | 0 | 7,208 / 7,198 | 1,889 / 1,885 | 1,148 / 1,140 | 397 / 393 | 634 / 631 | 188 / 188 | 465 / 452 | 405 / 367 |
| 3-0 | 1 | 4,449 / 4,438 | 1,938 / 1,934 | 1,590 / 1,579 | 867 / 852 | 913 / 911 | 367 / 367 | 908 / 891 | 879 / 795 |
| 3-0 | 2 | 3,447 / 3,441 | 1,778 / 1,771 | 1,802 / 1,785 | 1,138 / 1,128 | 1,114 / 1,109 | 499 / 496 | 1,043 / 1,023 | 943 / 865 |
| 3-1 | 0 | 12,477 / 12,448 | 2,798 / 2,791 | 1,932 / 1,916 | 676 / 665 | 966 / 956 | 265 / 264 | 755 / 735 | 647 / 579 |
| 3-1 | 1 | 8,149 / 8,131 | 2,871 / 2,864 | 2,669 / 2,649 | 1,471 / 1,442 | 1,491 / 1,485 | 513 / 511 | 1,514 / 1,472 | 1,329 / 1,190 |
| 3-1 | 2 | 6,104 / 6,088 | 2,711 / 2,702 | 3,017 / 2,984 | 1,974 / 1,949 | 1,784 / 1,768 | 771 / 765 | 1,745 / 1,706 | 1,558 / 1,416 |
| 3-2 | 0 | 15,230 / 15,192 | 2,763 / 2,758 | 2,336 / 2,317 | 885 / 868 | 933 / 928 | 258 / 256 | 907 / 880 | 725 / 667 |
| 3-2 | 1 | 10,169 / 10,140 | 2,942 / 2,934 | 3,044 / 3,016 | 1,764 / 1,744 | 1,625 / 1,617 | 476 / 475 | 1,863 / 1,820 | 1,511 / 1,379 |
| 3-2 | 2 | 7,810 / 7,787 | 2,789 / 2,781 | 3,446 / 3,415 | 2,559 / 2,525 | 1,852 / 1,839 | 694 / 690 | 2,210 / 2,176 | 1,784 / 1,638 |

`Dpa` (outs | bases | group): PAs / halves

| Outs | Group | 000 | 100 | 010 | 001 | 110 | 101 | 011 | 111 |
|---|---|---|---|---|---|---|---|---|---|
| 0 | top | 31,915 / 31,773 | 11,998 / 11,953 | 1,329 / 1,312 | 348 / 348 | 1,802 / 1,781 | 624 / 592 | 188 / 186 | 965 / 800 |
| 0 | heart | 27,899 / 27,730 | 9,388 / 9,204 | 1,783 / 1,710 | 368 / 363 | 4,685 / 4,507 | 2,015 / 1,835 | 583 / 577 | 2,211 / 1,767 |
| 0 | bottom | 43,569 / 43,348 | 16,048 / 15,671 | 2,190 / 2,116 | 395 / 390 | 5,440 / 5,225 | 1,959 / 1,791 | 558 / 545 | 2,767 / 2,063 |
| 0 | any | 104,618 / 103,646 | 37,846 / 36,388 | 5,369 / 5,058 | 1,125 / 1,100 | 12,067 / 11,317 | 4,647 / 4,061 | 1,342 / 1,295 | 6,022 / 4,037 |
| 1 | top | 19,805 / 19,780 | 5,891 / 5,824 | 1,774 / 1,730 | 662 / 658 | 2,765 / 2,726 | 1,292 / 1,252 | 731 / 726 | 2,100 / 1,788 |
| 1 | heart | 15,152 / 15,063 | 14,039 / 13,598 | 4,855 / 4,633 | 2,184 / 2,164 | 6,382 / 6,171 | 3,304 / 3,113 | 1,751 / 1,737 | 3,641 / 3,081 |
| 1 | bottom | 28,895 / 28,764 | 17,648 / 17,233 | 5,485 / 5,291 | 2,088 / 2,056 | 8,111 / 7,805 | 3,880 / 3,577 | 2,296 / 2,253 | 6,131 / 4,605 |
| 1 | any | 64,521 / 63,954 | 38,015 / 36,403 | 12,243 / 11,570 | 4,998 / 4,902 | 17,481 / 16,396 | 8,587 / 7,633 | 4,844 / 4,684 | 12,033 / 8,275 |
| 2 | top | 7,461 / 7,445 | 6,077 / 5,979 | 2,332 / 2,273 | 1,309 / 1,305 | 3,280 / 3,212 | 1,878 / 1,812 | 1,037 / 1,035 | 2,590 / 2,283 |
| 2 | heart | 16,593 / 16,469 | 13,258 / 12,835 | 5,634 / 5,420 | 3,530 / 3,509 | 6,011 / 5,830 | 3,414 / 3,282 | 1,904 / 1,897 | 3,309 / 2,747 |
| 2 | bottom | 22,082 / 21,989 | 17,345 / 16,735 | 7,129 / 6,859 | 4,154 / 4,124 | 9,544 / 9,137 | 5,632 / 5,261 | 3,148 / 3,121 | 7,751 / 6,098 |
| 2 | any | 46,675 / 46,276 | 37,107 / 35,012 | 15,291 / 14,404 | 9,111 / 8,994 | 19,110 / 17,817 | 11,072 / 10,052 | 6,165 / 6,079 | 13,833 / 10,111 |

`Dinplay` (outs | bases | group): PAs / halves

| Outs | Group | 000 | 100 | 010 | 001 | 110 | 101 | 011 | 111 |
|---|---|---|---|---|---|---|---|---|---|
| 0 | top | 19,993 / 19,904 | 5,148 / 5,145 | 1,962 / 1,936 | 551 / 546 | 828 / 822 | 264 / 255 | 333 / 322 | 599 / 545 |
| 0 | heart | 17,644 / 17,547 | 4,722 / 4,686 | 1,934 / 1,840 | 547 / 534 | 2,319 / 2,264 | 874 / 836 | 1,082 / 1,053 | 1,323 / 1,212 |
| 0 | bottom | 25,591 / 25,465 | 6,801 / 6,730 | 2,300 / 2,201 | 587 / 573 | 2,171 / 2,113 | 825 / 793 | 945 / 911 | 1,506 / 1,333 |
| 0 | any | 63,921 / 63,398 | 16,830 / 16,566 | 6,275 / 5,852 | 1,710 / 1,648 | 5,362 / 5,161 | 1,987 / 1,860 | 2,379 / 2,229 | 3,465 / 2,857 |
| 1 | top | 12,528 / 12,507 | 3,017 / 3,009 | 1,748 / 1,717 | 771 / 762 | 1,586 / 1,573 | 586 / 578 | 868 / 852 | 1,319 / 1,226 |
| 1 | heart | 9,860 / 9,801 | 6,948 / 6,873 | 4,423 / 4,168 | 2,226 / 2,183 | 3,452 / 3,363 | 1,489 / 1,446 | 1,985 / 1,934 | 2,183 / 2,033 |
| 1 | bottom | 16,832 / 16,757 | 8,578 / 8,504 | 4,633 / 4,437 | 1,944 / 1,905 | 4,039 / 3,927 | 1,609 / 1,550 | 2,298 / 2,228 | 3,341 / 2,985 |
| 1 | any | 39,589 / 39,260 | 18,731 / 18,421 | 10,898 / 10,201 | 4,990 / 4,851 | 9,191 / 8,810 | 3,729 / 3,524 | 5,213 / 4,935 | 6,937 / 5,824 |
| 2 | top | 4,812 / 4,795 | 2,942 / 2,931 | 2,141 / 2,067 | 1,197 / 1,180 | 1,845 / 1,814 | 833 / 818 | 1,089 / 1,076 | 1,577 / 1,533 |
| 2 | heart | 10,639 / 10,554 | 6,490 / 6,409 | 4,439 / 4,229 | 2,850 / 2,822 | 3,188 / 3,115 | 1,621 / 1,587 | 1,843 / 1,830 | 1,913 / 1,821 |
| 2 | bottom | 12,774 / 12,717 | 8,213 / 8,071 | 5,371 / 5,116 | 3,132 / 3,093 | 4,796 / 4,654 | 2,334 / 2,240 | 2,930 / 2,886 | 4,055 / 3,776 |
| 2 | any | 28,509 / 28,253 | 17,837 / 17,357 | 12,097 / 11,262 | 7,270 / 7,117 | 9,962 / 9,493 | 4,853 / 4,614 | 5,926 / 5,749 | 7,638 / 6,859 |

### B4 expected runs from `Dpa[outs|bases|any]` beside `RE_BY_LEVEL['hs']` (flag = differs by more than 0.10)

| State | Ours | RE_BY_LEVEL['hs'] | Difference | Flag |
|---|---|---|---|---|
| 0|000 | 0.729 | 1.069 | -0.340 | yes |
| 0|100 | 1.281 | 1.664 | -0.383 | yes |
| 0|010 | 1.586 | 1.876 | -0.290 | yes |
| 0|001 | 1.670 | 2.038 | -0.368 | yes |
| 0|110 | 2.003 | 2.531 | -0.528 | yes |
| 0|101 | 2.379 | 2.603 | -0.224 | yes |
| 0|011 | 2.428 | 2.828 | -0.400 | yes |
| 0|111 | 2.937 | 3.528 | -0.591 | yes |
| 1|000 | 0.352 | 0.555 | -0.203 | yes |
| 1|100 | 0.731 | 0.968 | -0.237 | yes |
| 1|010 | 0.909 | 1.135 | -0.226 | yes |
| 1|001 | 1.237 | 1.358 | -0.121 | yes |
| 1|110 | 1.216 | 1.600 | -0.384 | yes |
| 1|101 | 1.607 | 1.732 | -0.125 | yes |
| 1|011 | 1.690 | 1.953 | -0.263 | yes |
| 1|111 | 1.974 | 2.470 | -0.496 | yes |
| 2|000 | 0.117 | 0.191 | -0.074 |  |
| 2|100 | 0.289 | 0.399 | -0.110 | yes |
| 2|010 | 0.384 | 0.496 | -0.112 | yes |
| 2|001 | 0.491 | 0.620 | -0.129 | yes |
| 2|110 | 0.533 | 0.735 | -0.202 | yes |
| 2|101 | 0.699 | 0.810 | -0.111 | yes |
| 2|011 | 0.738 | 0.948 | -0.210 | yes |
| 2|111 | 0.984 | 1.282 | -0.298 | yes |

### B4 expected runs by count minus 0-0 (0 outs, bases empty, from `D`) beside `CV_BY_LEVEL['hs']`

| Count | Ours | CV_BY_LEVEL['hs'] | Difference |
|---|---|---|---|
| 0-0 | +0.000 | +0.000 | +0.000 |
| 0-1 | -0.096 | -0.085 | -0.011 |
| 0-2 | -0.208 | -0.206 | -0.002 |
| 1-0 | +0.091 | +0.074 | +0.017 |
| 1-1 | -0.021 | -0.021 | +0.000 |
| 1-2 | -0.155 | -0.149 | -0.006 |
| 2-0 | +0.247 | +0.202 | +0.045 |
| 2-1 | +0.109 | +0.095 | +0.014 |
| 2-2 | -0.067 | -0.076 | +0.009 |
| 3-0 | +0.474 | +0.415 | +0.059 |
| 3-1 | +0.318 | +0.314 | +0.004 |
| 3-2 | +0.121 | +0.114 | +0.007 |

### B4 the group of the hitter coming up: expected runs from `Dpa`

| State | top | heart | bottom | any | heart − bottom | top − bottom |
|---|---|---|---|---|---|---|
| 0|000 | 0.813 | 0.650 | 0.717 | 0.729 | -0.067 | +0.096 |
| 0|100 | 1.403 | 1.228 | 1.222 | 1.281 | +0.007 | +0.181 |
| 0|010 | 1.706 | 1.511 | 1.568 | 1.586 | -0.057 | +0.137 |
| 0|001 | 1.670 | 1.645 | 1.705 | 1.670 | -0.060 | -0.035 |
| 0|110 | 2.117 | 2.041 | 1.938 | 2.003 | +0.103 | +0.178 |
| 0|101 | 2.528 | 2.370 | 2.338 | 2.379 | +0.032 | +0.190 |
| 0|011 | 2.724 | 2.388 | 2.349 | 2.428 | +0.038 | +0.375 |
| 0|111 | 3.171 | 2.907 | 2.884 | 2.937 | +0.023 | +0.287 |
| 1|000 | 0.398 | 0.329 | 0.331 | 0.352 | -0.002 | +0.067 |
| 1|100 | 0.825 | 0.771 | 0.669 | 0.731 | +0.101 | +0.156 |
| 1|010 | 1.010 | 0.939 | 0.851 | 0.909 | +0.087 | +0.159 |
| 1|001 | 1.312 | 1.239 | 1.213 | 1.237 | +0.026 | +0.098 |
| 1|110 | 1.359 | 1.256 | 1.131 | 1.216 | +0.125 | +0.228 |
| 1|101 | 1.827 | 1.598 | 1.546 | 1.607 | +0.051 | +0.281 |
| 1|011 | 1.843 | 1.717 | 1.626 | 1.690 | +0.092 | +0.218 |
| 1|111 | 2.168 | 1.953 | 1.913 | 1.974 | +0.040 | +0.255 |
| 2|000 | 0.152 | 0.125 | 0.100 | 0.117 | +0.025 | +0.052 |
| 2|100 | 0.352 | 0.299 | 0.258 | 0.289 | +0.041 | +0.094 |
| 2|010 | 0.428 | 0.398 | 0.359 | 0.384 | +0.039 | +0.069 |
| 2|001 | 0.568 | 0.502 | 0.458 | 0.491 | +0.044 | +0.109 |
| 2|110 | 0.579 | 0.570 | 0.493 | 0.533 | +0.076 | +0.085 |
| 2|101 | 0.783 | 0.710 | 0.665 | 0.699 | +0.045 | +0.117 |
| 2|011 | 0.832 | 0.756 | 0.694 | 0.738 | +0.062 | +0.139 |
| 2|111 | 1.064 | 1.074 | 0.919 | 0.984 | +0.155 | +0.145 |

### B4 PAs with a runner moving during the PA, by starting bases

| Bases | PAs | Share with a runner moving |
|---|---|---|
| 000 | 215,763 | 0.1% |
| 100 | 112,677 | 25.1% |
| 010 | 32,811 | 15.2% |
| 001 | 15,193 | 7.1% |
| 110 | 48,562 | 16.9% |
| 101 | 24,134 | 36.5% |
| 011 | 12,261 | 7.9% |
| 111 | 31,847 | 7.2% |

### B4b batting-group ratios (`groups.ratio`, O/E against the base table)

| Group | Pitches | ball | hbp | called | whiff | foul | inplay |
|---|---|---|---|---|---|---|---|
| top | 412,817 | 1.018 | 0.991 | 1.007 | 0.852 | 0.995 | 1.045 |
| heart | 576,373 | 0.995 | 1.033 | 0.949 | 0.964 | 1.031 | 1.063 |
| bottom | 851,594 | 0.994 | 0.980 | 1.030 | 1.093 | 0.983 | 0.940 |
| any | (all) | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 | 1.000 |

Pitches with no lineup spot (in no group): 22,940. Expected runs of a ball in play (`Dinplay`, averaged over the HS mix of states): top 0.843, heart 0.769, bottom 0.745, any 0.777.

### B5 chase ratios (`chase`, job 5): rate aimed at the chase point ÷ rate aimed anywhere in the zone, same misses (Single-A 2021–2025, landing grid, contract 3.2 step 4)

Aims (x ft toward the far side, z ft above the called bottom on a 1.9 ft zone): chase_away [1.440, 0.950], chase_down [0.000, -0.500], chase_up [0.000, 2.300]; misses (sx, sz, ft): Change-Up [0.788, 0.968], Curveball [0.900, 1.042], Fastball [0.755, 1.031], Slider [0.847, 1.069], other [0.791, 1.032].

| Kind | Intent | Count group | Pitches of the kind | ball | hbp | called | whiff | foul | inplay |
|---|---|---|---|---|---|---|---|---|---|
| Fastball | chase_up | first | 126,890 | 1.276 | 0.803 | 0.603 | 0.950 | 0.839 | 0.680 |
| Fastball | chase_up | ahead | 45,251 | 1.281 | 0.808 | 0.566 | 0.959 | 0.848 | 0.681 |
| Fastball | chase_up | even | 40,812 | 1.284 | 0.806 | 0.569 | 0.955 | 0.842 | 0.680 |
| Fastball | chase_up | behind | 149,444 | 1.283 | 0.803 | 0.597 | 0.953 | 0.830 | 0.676 |
| Fastball | chase_up | two_strikes | 111,648 | 1.274 | 0.826 | 0.526 | 1.001 | 0.862 | 0.697 |
| Fastball | chase_down | first | 126,890 | 1.334 | 0.186 | 0.667 | 1.030 | 0.564 | 0.648 |
| Fastball | chase_down | ahead | 45,251 | 1.352 | 0.185 | 0.704 | 1.000 | 0.562 | 0.653 |
| Fastball | chase_down | even | 40,812 | 1.354 | 0.185 | 0.707 | 1.000 | 0.566 | 0.653 |
| Fastball | chase_down | behind | 149,444 | 1.346 | 0.187 | 0.681 | 1.008 | 0.570 | 0.655 |
| Fastball | chase_down | two_strikes | 111,648 | 1.397 | 0.181 | 0.751 | 0.964 | 0.560 | 0.649 |
| Fastball | chase_away | first | 126,890 | 1.583 | 0.024 | 0.532 | 0.635 | 0.401 | 0.372 |
| Fastball | chase_away | ahead | 45,251 | 1.615 | 0.026 | 0.556 | 0.645 | 0.421 | 0.387 |
| Fastball | chase_away | even | 40,812 | 1.620 | 0.024 | 0.560 | 0.650 | 0.422 | 0.388 |
| Fastball | chase_away | behind | 149,444 | 1.605 | 0.027 | 0.549 | 0.643 | 0.407 | 0.378 |
| Fastball | chase_away | two_strikes | 111,648 | 1.654 | 0.023 | 0.554 | 0.674 | 0.459 | 0.418 |
| Curveball | chase_up | first | 17,545 | 1.329 | 0.957 | 0.680 | 0.657 | 0.752 | 0.639 |
| Curveball | chase_up | ahead | 10,241 | 1.336 | 0.960 | 0.688 | 0.659 | 0.745 | 0.635 |
| Curveball | chase_up | even | 7,733 | 1.336 | 0.961 | 0.690 | 0.660 | 0.744 | 0.635 |
| Curveball | chase_up | behind | 9,479 | 1.334 | 0.960 | 0.685 | 0.659 | 0.750 | 0.637 |
| Curveball | chase_up | two_strikes | 25,777 | 1.354 | 0.956 | 0.704 | 0.639 | 0.727 | 0.630 |
| Curveball | chase_down | first | 17,545 | 1.214 | 0.323 | 0.574 | 1.408 | 0.685 | 0.691 |
| Curveball | chase_down | ahead | 10,241 | 1.214 | 0.323 | 0.571 | 1.391 | 0.685 | 0.691 |
| Curveball | chase_down | even | 7,733 | 1.215 | 0.323 | 0.569 | 1.385 | 0.686 | 0.690 |
| Curveball | chase_down | behind | 9,479 | 1.215 | 0.323 | 0.571 | 1.394 | 0.686 | 0.690 |
| Curveball | chase_down | two_strikes | 25,777 | 1.203 | 0.325 | 0.555 | 1.411 | 0.708 | 0.697 |
| Curveball | chase_away | first | 17,545 | 1.463 | 0.018 | 0.559 | 0.728 | 0.495 | 0.544 |
| Curveball | chase_away | ahead | 10,241 | 1.471 | 0.018 | 0.567 | 0.728 | 0.493 | 0.546 |
| Curveball | chase_away | even | 7,733 | 1.471 | 0.018 | 0.568 | 0.726 | 0.495 | 0.545 |
| Curveball | chase_away | behind | 9,479 | 1.469 | 0.018 | 0.564 | 0.727 | 0.496 | 0.546 |
| Curveball | chase_away | two_strikes | 25,777 | 1.481 | 0.017 | 0.567 | 0.723 | 0.497 | 0.563 |
| Slider | chase_up | first | 38,605 | 1.351 | 0.877 | 0.713 | 0.606 | 0.747 | 0.642 |
| Slider | chase_up | ahead | 24,077 | 1.364 | 0.879 | 0.727 | 0.616 | 0.739 | 0.639 |
| Slider | chase_up | even | 18,508 | 1.364 | 0.881 | 0.726 | 0.621 | 0.738 | 0.637 |
| Slider | chase_up | behind | 26,226 | 1.361 | 0.880 | 0.720 | 0.610 | 0.742 | 0.640 |
| Slider | chase_up | two_strikes | 57,254 | 1.394 | 0.881 | 0.749 | 0.615 | 0.718 | 0.626 |
| Slider | chase_down | first | 38,605 | 1.196 | 0.279 | 0.583 | 1.392 | 0.694 | 0.709 |
| Slider | chase_down | ahead | 24,077 | 1.198 | 0.278 | 0.573 | 1.363 | 0.696 | 0.712 |
| Slider | chase_down | even | 18,508 | 1.199 | 0.277 | 0.574 | 1.359 | 0.695 | 0.714 |
| Slider | chase_down | behind | 26,226 | 1.197 | 0.278 | 0.578 | 1.374 | 0.695 | 0.712 |
| Slider | chase_down | two_strikes | 57,254 | 1.190 | 0.279 | 0.556 | 1.367 | 0.715 | 0.727 |
| Slider | chase_away | first | 38,605 | 1.493 | 0.018 | 0.533 | 0.750 | 0.461 | 0.520 |
| Slider | chase_away | ahead | 24,077 | 1.506 | 0.018 | 0.543 | 0.758 | 0.466 | 0.521 |
| Slider | chase_away | even | 18,508 | 1.507 | 0.019 | 0.541 | 0.757 | 0.467 | 0.523 |
| Slider | chase_away | behind | 26,226 | 1.502 | 0.018 | 0.538 | 0.755 | 0.464 | 0.523 |
| Slider | chase_away | two_strikes | 57,254 | 1.518 | 0.018 | 0.536 | 0.771 | 0.482 | 0.557 |
| Change-Up | chase_up | first | 25,103 | 1.411 | 0.892 | 0.672 | 0.666 | 0.755 | 0.635 |
| Change-Up | chase_up | ahead | 17,515 | 1.422 | 0.893 | 0.688 | 0.673 | 0.743 | 0.625 |
| Change-Up | chase_up | even | 13,073 | 1.424 | 0.893 | 0.687 | 0.671 | 0.742 | 0.625 |
| Change-Up | chase_up | behind | 16,017 | 1.421 | 0.891 | 0.685 | 0.665 | 0.746 | 0.629 |
| Change-Up | chase_up | two_strikes | 31,839 | 1.447 | 0.895 | 0.707 | 0.667 | 0.728 | 0.617 |
| Change-Up | chase_down | first | 25,103 | 1.318 | 0.213 | 0.542 | 1.279 | 0.617 | 0.628 |
| Change-Up | chase_down | ahead | 17,515 | 1.320 | 0.214 | 0.533 | 1.271 | 0.629 | 0.637 |
| Change-Up | chase_down | even | 13,073 | 1.316 | 0.214 | 0.534 | 1.280 | 0.628 | 0.637 |
| Change-Up | chase_down | behind | 16,017 | 1.314 | 0.214 | 0.533 | 1.286 | 0.624 | 0.635 |
| Change-Up | chase_down | two_strikes | 31,839 | 1.320 | 0.213 | 0.518 | 1.277 | 0.644 | 0.650 |
| Change-Up | chase_away | first | 25,103 | 1.603 | 0.018 | 0.500 | 0.695 | 0.460 | 0.541 |
| Change-Up | chase_away | ahead | 17,515 | 1.612 | 0.018 | 0.496 | 0.703 | 0.467 | 0.547 |
| Change-Up | chase_away | even | 13,073 | 1.614 | 0.018 | 0.495 | 0.696 | 0.468 | 0.550 |
| Change-Up | chase_away | behind | 16,017 | 1.613 | 0.018 | 0.499 | 0.694 | 0.463 | 0.543 |
| Change-Up | chase_away | two_strikes | 31,839 | 1.617 | 0.017 | 0.483 | 0.710 | 0.486 | 0.583 |
| other | chase_up | first | 438 | 1.343 | 0.843 | 0.644 | 0.764 | 0.795 | 0.661 |
| other | chase_up | ahead | 239 | 1.343 | 0.843 | 0.644 | 0.764 | 0.795 | 0.661 |
| other | chase_up | even | 203 | 1.343 | 0.843 | 0.644 | 0.764 | 0.795 | 0.661 |
| other | chase_up | behind | 497 | 1.343 | 0.843 | 0.645 | 0.764 | 0.794 | 0.661 |
| other | chase_up | two_strikes | 574 | 1.344 | 0.843 | 0.644 | 0.763 | 0.795 | 0.661 |
| other | chase_down | first | 438 | 1.283 | 0.222 | 0.624 | 1.227 | 0.624 | 0.671 |
| other | chase_down | ahead | 239 | 1.283 | 0.222 | 0.625 | 1.227 | 0.624 | 0.671 |
| other | chase_down | even | 203 | 1.283 | 0.222 | 0.625 | 1.226 | 0.624 | 0.671 |
| other | chase_down | behind | 497 | 1.283 | 0.222 | 0.624 | 1.227 | 0.624 | 0.671 |
| other | chase_down | two_strikes | 574 | 1.283 | 0.222 | 0.625 | 1.226 | 0.624 | 0.671 |
| other | chase_away | first | 438 | 1.581 | 0.020 | 0.534 | 0.702 | 0.449 | 0.468 |
| other | chase_away | ahead | 239 | 1.582 | 0.020 | 0.535 | 0.702 | 0.449 | 0.468 |
| other | chase_away | even | 203 | 1.582 | 0.020 | 0.535 | 0.702 | 0.449 | 0.469 |
| other | chase_away | behind | 497 | 1.582 | 0.020 | 0.534 | 0.702 | 0.448 | 0.469 |
| other | chase_away | two_strikes | 574 | 1.582 | 0.020 | 0.535 | 0.702 | 0.449 | 0.469 |

### B5 in-play adjustment (`inplay_adj`, runs allowed: balls in play aimed at the chase point minus aimed anywhere in the zone, Statcast `delta_run_exp`), with its game-bootstrap SE

| Kind | chase_up | chase_down | chase_away |
|---|---|---|---|
| Fastball | -0.0068 (0.0012) | +0.0061 (0.0012) | -0.0064 (0.0020) |
| Curveball | -0.0084 (0.0011) | +0.0032 (0.0011) | -0.0090 (0.0017) |
| Slider | -0.0074 (0.0012) | +0.0031 (0.0011) | -0.0128 (0.0019) |
| Change-Up | -0.0057 (0.0013) | +0.0005 (0.0013) | -0.0163 (0.0020) |
| other | -0.0071 (0.0012) | +0.0040 (0.0011) | -0.0106 (0.0019) |

### B6 wild pitch + passed ball per `chase_down` pitch with a runner on (`wp`): MLB rates by height, mixed over where an aimed `chase_down` pitch lands

| Kind | wp | Landing share (dirt (<= -1.0 ft below zone) / very low (-1.0 to -0.5) / low (-0.5 to bottom) / zone lower half / zone upper half / above zone) | MLB rate by height |
|---|---|---|---|
| Fastball | 0.0325 | 0.347 / 0.195 / 0.185 / 0.190 / 0.068 / 0.015 | 0.0809 / 0.0162 / 0.0047 / 0.0014 / 0.0008 / 0.0046 |
| Curveball | 0.0324 | 0.349 / 0.193 / 0.184 / 0.190 / 0.069 / 0.016 | 0.0848 / 0.0118 / 0.0016 / 0.0007 / 0.0004 / 0.0072 |
| Slider | 0.0297 | 0.352 / 0.188 / 0.180 / 0.189 / 0.072 / 0.018 | 0.0751 / 0.0123 / 0.0027 / 0.0010 / 0.0007 / 0.0092 |
| Change-Up | 0.0301 | 0.338 / 0.207 / 0.195 / 0.190 / 0.060 / 0.011 | 0.0839 / 0.0056 / 0.0016 / 0.0006 / 0.0011 / 0.0098 |
| other | 0.0311 | 0.347 / 0.195 / 0.185 / 0.190 / 0.068 / 0.015 | 0.0804 / 0.0114 / 0.0030 / 0.0011 / 0.0007 / 0.0054 |

### B7 spot table (`spots`, job 5): gain in runs of aiming at the middle of the third over aiming anywhere in the zone, same misses (positive = fewer runs), [gain, SE by game bootstrap]

Passes the spot rule (contract 4.3) = the best of the four has gain > 0.010 and > 2 SE.

| Cell | Pitches | up | down | in | away | Spot rule |
|---|---|---|---|---|---|---|
| CB|ahead|opp | 3,644 | +0.0011 (0.0001) | +0.0087 (0.0001) | -0.0039 (0.0001) | +0.0047 (0.0001) | — |
| CB|ahead|same | 6,597 | +0.0009 (0.0001) | +0.0085 (0.0001) | -0.0052 (0.0002) | +0.0059 (0.0001) | — |
| CB|behind|opp | 3,773 | +0.0012 (0.0001) | +0.0087 (0.0001) | -0.0039 (0.0001) | +0.0047 (0.0001) | — |
| CB|behind|same | 5,706 | +0.0009 (0.0001) | +0.0085 (0.0001) | -0.0051 (0.0002) | +0.0058 (0.0001) | — |
| CB|even|opp | 2,994 | +0.0011 (0.0001) | +0.0087 (0.0001) | -0.0040 (0.0001) | +0.0048 (0.0001) | — |
| CB|even|same | 4,739 | +0.0009 (0.0001) | +0.0086 (0.0001) | -0.0051 (0.0002) | +0.0058 (0.0001) | — |
| CB|first|opp | 6,333 | +0.0012 (0.0001) | +0.0086 (0.0001) | -0.0039 (0.0001) | +0.0047 (0.0001) | — |
| CB|first|same | 11,212 | +0.0009 (0.0001) | +0.0084 (0.0001) | -0.0050 (0.0002) | +0.0058 (0.0001) | — |
| CB|two_strikes|opp | 10,759 | +0.0009 (0.0001) | +0.0092 (0.0002) | -0.0038 (0.0002) | +0.0046 (0.0002) | — |
| CB|two_strikes|same | 15,018 | +0.0003 (0.0002) | +0.0091 (0.0002) | -0.0056 (0.0002) | +0.0062 (0.0002) | — |
| CH|ahead|opp | 13,491 | +0.0010 (0.0002) | +0.0087 (0.0002) | -0.0040 (0.0002) | +0.0053 (0.0002) | — |
| CH|ahead|same | 4,024 | +0.0015 (0.0002) | +0.0087 (0.0002) | -0.0030 (0.0002) | +0.0042 (0.0002) | — |
| CH|behind|opp | 11,476 | +0.0012 (0.0002) | +0.0089 (0.0002) | -0.0039 (0.0002) | +0.0053 (0.0002) | — |
| CH|behind|same | 4,541 | +0.0016 (0.0002) | +0.0087 (0.0002) | -0.0030 (0.0002) | +0.0042 (0.0002) | — |
| CH|even|opp | 9,627 | +0.0010 (0.0002) | +0.0089 (0.0002) | -0.0040 (0.0002) | +0.0053 (0.0002) | — |
| CH|even|same | 3,446 | +0.0015 (0.0002) | +0.0087 (0.0002) | -0.0031 (0.0002) | +0.0043 (0.0002) | — |
| CH|first|opp | 19,506 | +0.0011 (0.0002) | +0.0085 (0.0002) | -0.0038 (0.0002) | +0.0051 (0.0002) | — |
| CH|first|same | 5,597 | +0.0015 (0.0002) | +0.0086 (0.0002) | -0.0031 (0.0002) | +0.0043 (0.0002) | — |
| CH|two_strikes|opp | 22,258 | +0.0005 (0.0002) | +0.0093 (0.0002) | -0.0041 (0.0002) | +0.0052 (0.0002) | — |
| CH|two_strikes|same | 9,581 | +0.0011 (0.0002) | +0.0092 (0.0002) | -0.0032 (0.0002) | +0.0042 (0.0002) | — |
| FB|ahead|opp | 11,990 | +0.0048 (0.0002) | +0.0057 (0.0002) | -0.0033 (0.0002) | +0.0043 (0.0002) | — |
| FB|ahead|same | 13,258 | +0.0051 (0.0002) | +0.0053 (0.0002) | -0.0022 (0.0002) | +0.0032 (0.0002) | — |
| FB|behind|opp | 46,058 | +0.0049 (0.0002) | +0.0062 (0.0002) | -0.0029 (0.0002) | +0.0040 (0.0002) | — |
| FB|behind|same | 46,453 | +0.0053 (0.0002) | +0.0056 (0.0002) | -0.0013 (0.0002) | +0.0026 (0.0002) | — |
| FB|even|opp | 11,175 | +0.0048 (0.0002) | +0.0057 (0.0002) | -0.0031 (0.0002) | +0.0041 (0.0002) | — |
| FB|even|same | 12,251 | +0.0049 (0.0002) | +0.0055 (0.0002) | -0.0021 (0.0002) | +0.0031 (0.0002) | — |
| FB|first|opp | 36,661 | +0.0043 (0.0002) | +0.0058 (0.0002) | -0.0032 (0.0002) | +0.0041 (0.0002) | — |
| FB|first|same | 37,623 | +0.0046 (0.0002) | +0.0054 (0.0002) | -0.0019 (0.0002) | +0.0029 (0.0002) | — |
| FB|two_strikes|opp | 33,566 | +0.0058 (0.0002) | +0.0052 (0.0002) | -0.0040 (0.0003) | +0.0048 (0.0002) | — |
| FB|two_strikes|same | 35,478 | +0.0059 (0.0002) | +0.0047 (0.0002) | -0.0027 (0.0003) | +0.0035 (0.0002) | — |
| FC|ahead|opp | 2,000 | +0.0024 (0.0001) | +0.0079 (0.0002) | -0.0027 (0.0002) | +0.0037 (0.0002) | — |
| FC|ahead|same | 3,626 | +0.0023 (0.0001) | +0.0078 (0.0002) | -0.0036 (0.0002) | +0.0045 (0.0002) | — |
| FC|behind|opp | 3,676 | +0.0024 (0.0001) | +0.0080 (0.0002) | -0.0026 (0.0002) | +0.0036 (0.0002) | — |
| FC|behind|same | 5,426 | +0.0022 (0.0001) | +0.0079 (0.0002) | -0.0036 (0.0002) | +0.0045 (0.0002) | — |
| FC|even|opp | 1,805 | +0.0024 (0.0001) | +0.0079 (0.0002) | -0.0028 (0.0002) | +0.0038 (0.0002) | — |
| FC|even|same | 2,771 | +0.0022 (0.0001) | +0.0078 (0.0001) | -0.0036 (0.0002) | +0.0046 (0.0002) | — |
| FC|first|opp | 3,718 | +0.0024 (0.0001) | +0.0080 (0.0001) | -0.0027 (0.0002) | +0.0036 (0.0002) | — |
| FC|first|same | 6,548 | +0.0022 (0.0001) | +0.0077 (0.0002) | -0.0036 (0.0002) | +0.0045 (0.0002) | — |
| FC|two_strikes|opp | 4,216 | +0.0023 (0.0002) | +0.0080 (0.0002) | -0.0028 (0.0002) | +0.0037 (0.0002) | — |
| FC|two_strikes|same | 7,095 | +0.0021 (0.0002) | +0.0079 (0.0002) | -0.0039 (0.0002) | +0.0048 (0.0002) | — |
| SI|ahead|opp | 6,489 | +0.0033 (0.0002) | +0.0067 (0.0002) | -0.0036 (0.0002) | +0.0045 (0.0002) | — |
| SI|ahead|same | 7,888 | +0.0030 (0.0002) | +0.0070 (0.0002) | -0.0010 (0.0002) | +0.0022 (0.0002) | — |
| SI|behind|opp | 22,647 | +0.0034 (0.0002) | +0.0071 (0.0002) | -0.0037 (0.0002) | +0.0047 (0.0002) | — |
| SI|behind|same | 25,184 | +0.0033 (0.0002) | +0.0071 (0.0002) | +0.0001 (0.0002) | +0.0013 (0.0002) | — |
| SI|even|opp | 5,829 | +0.0033 (0.0002) | +0.0068 (0.0002) | -0.0037 (0.0002) | +0.0046 (0.0002) | — |
| SI|even|same | 6,981 | +0.0031 (0.0002) | +0.0070 (0.0002) | -0.0011 (0.0002) | +0.0023 (0.0002) | — |
| SI|first|opp | 19,486 | +0.0031 (0.0002) | +0.0067 (0.0002) | -0.0035 (0.0002) | +0.0044 (0.0002) | — |
| SI|first|same | 22,854 | +0.0027 (0.0002) | +0.0070 (0.0002) | -0.0009 (0.0002) | +0.0021 (0.0002) | — |
| SI|two_strikes|opp | 15,527 | +0.0037 (0.0002) | +0.0064 (0.0002) | -0.0038 (0.0002) | +0.0047 (0.0002) | — |
| SI|two_strikes|same | 15,766 | +0.0032 (0.0002) | +0.0071 (0.0002) | -0.0009 (0.0002) | +0.0021 (0.0002) | — |
| SL|ahead|opp | 6,965 | +0.0011 (0.0001) | +0.0090 (0.0002) | -0.0033 (0.0002) | +0.0039 (0.0002) | — |
| SL|ahead|same | 17,112 | +0.0007 (0.0001) | +0.0088 (0.0001) | -0.0057 (0.0002) | +0.0063 (0.0002) | — |
| SL|behind|opp | 9,586 | +0.0012 (0.0001) | +0.0090 (0.0002) | -0.0031 (0.0002) | +0.0037 (0.0002) | — |
| SL|behind|same | 16,640 | +0.0009 (0.0001) | +0.0088 (0.0001) | -0.0054 (0.0002) | +0.0061 (0.0002) | — |
| SL|even|opp | 6,410 | +0.0012 (0.0001) | +0.0088 (0.0002) | -0.0033 (0.0002) | +0.0038 (0.0002) | — |
| SL|even|same | 12,098 | +0.0008 (0.0001) | +0.0087 (0.0002) | -0.0056 (0.0002) | +0.0063 (0.0002) | — |
| SL|first|opp | 11,511 | +0.0011 (0.0001) | +0.0089 (0.0001) | -0.0032 (0.0002) | +0.0038 (0.0001) | — |
| SL|first|same | 27,094 | +0.0009 (0.0001) | +0.0086 (0.0001) | -0.0054 (0.0002) | +0.0060 (0.0002) | — |
| SL|two_strikes|opp | 20,563 | +0.0008 (0.0002) | +0.0095 (0.0002) | -0.0032 (0.0002) | +0.0037 (0.0002) | — |
| SL|two_strikes|same | 36,691 | +0.0001 (0.0002) | +0.0094 (0.0002) | -0.0065 (0.0002) | +0.0071 (0.0002) | — |

