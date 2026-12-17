# A1 Now numbers: definitions (for the independent recompute)

Every number the dashboard's Now half shows, defined from the raw rows. Written so a second program can recompute them
without reading or importing `web/lib/dash_now.ts`. Input: `out/a1_raw.json`. Output to compare: `out/a1_module.json`.

## Input (`out/a1_raw.json`)

`{ checkLevel, windows, pitchers: [{ id, hand, pitches: [{id, name, kind}], games: [{id, date}], events: [...], uploads: [...] }] }`

- `events`: the game app's raw pitch docs (PitchIQ). Fields used: `gameId`, `n` (pitch number in the game), `type`,
  `deletedAt`, `legacy`, `pitchId`, `pitchName`, `kind`, `thrown`, `thrownId`, `bs` (hitter side L/R), `ph`, `count`
  ("b-s", before the pitch), `res` (ball, cstrike, whiff, foul, play, hbp), `out` (OUT, E, 1B, 2B, 3B, HR), `contact`
  (weak, solid, hard; optional), `paEnd` (k, walk, hbp, out, hit, hard; null when the at-bat goes on), `sit.bases`
  (three booleans, before the pitch), `sit.outs` (before the pitch), `aim` ({intent, spot}), `quad`, `locCell`
  ([row, col]), `radar`, `v08.radar`.
- `uploads`: TrackMan pitches (`upload_pitches` rows plus `session_type`, `session_date`).

## Rows

**PitchIQ rows.** Keep an event when: `type` is missing or "pitch"; not `deletedAt`; not `legacy`; `res` is one of the six
results; its `gameId` is in `games` (that gives its date); its count is readable (`count` matching `^[0-3]-[0-2]$`, else
`sit.balls`/`sit.strikes` both integers in range). Sort by game id (string order), then `n`, then `seq`.
- Pitch: the pitch thrown. When `thrown` is set and differs from `pitchName` (a cross-up), the key is `thrownId` (or
  "name:" + `thrown` if no id) and the name is `thrown`; otherwise the key is `pitchId` (or "name:" + `pitchName`) and
  the name is `pitchName`. The display name and kind come from the pitcher's `pitches` list (by id; for a "name:" key, by
  name); else the event's own name and `kind`.
- Hitter side: `bs` if L or R; else from `sit.same_side` and the pitcher's hand (`ph`, else the pitcher's `hand`).
- At-bat end: paEnd k -> k, walk -> walk, hbp -> hbp, out/hit/hard -> "bip"; anything else -> none.
- Out (play result): only when `res` is play and `out` is set. Contact: only when `res` is play and contact is weak, solid
  or hard.
- Situation: bases = `sit.bases` when it is an array of 3 (each as a boolean); outs = `sit.outs` when it is 0, 1 or 2.
  Either missing: the pitch has no known situation.
- Called cell (catcher's view, 5x5 grid, row 0 top, column 0 the catcher's left). If the event has an `aim` object:
  code = `aim.spot` when `aim.intent` is "strike", else `aim.intent`. With inC = 3 for a left-handed hitter, else 1;
  awC = 1 for a left-handed hitter, else 3; off = 0 for a left-handed hitter, else 4:
  up [1,2], down [3,2], in [2,inC], away [2,awC], up_in [1,inC], up_away [1,awC], down_in [3,inC], down_away [3,awC],
  chase_up [0,2], chase_down [4,2], chase_away [2,off]; any other code (including a strike with no spot): no cell.
  If there is no `aim` object, use `quad` with the same inC/awC: middle [2,2], down-middle [3,2], up-in [1,inC],
  up-away [1,awC], down-in [3,inC], down-away [3,awC], chase [0,2] when the event's `kind` is FB, SI or FC, else [4,2];
  anything else: no cell.
- Landed cell: `locCell` when it is an array of two integers inside the 5x5 (0-4 each), or one of [-1,2], [2,-1], [2,5],
  [5,2]. Otherwise none.
- In the zone: landed cell with row 1-3 and column 1-3 -> yes; landed elsewhere -> no; no landed cell -> unknown.
- Velocity: `radar` (else `v08.radar`) as a number, only when above 40.

**TrackMan rows.** Keep an upload pitch when `session_type` is "game", not `excluded`, balls and strikes not null, and
`res` is one of the six. Sort by session date, then upload id, then idx; number them 1, 2, ... within each date. Game =
"tm:" + date. Key = "tm:" + (`pitch_name` or `pitch_type`); name the same without "tm:"; kind = `kind`. At-bat end:
play -> bip; hbp -> hbp; ball with 3 balls -> walk; whiff or cstrike with 2 strikes -> k; else none. No play result,
no situation, no called or landed cell. In the zone: plate_x and plate_z both numbers -> |x| <= 0.83 and 1.5 <= z <= 3.5;
else unknown. Velocity: `velo_mph` when above 40. Side: `batter_side` if L or R.

**Sources.** pitchiq = PitchIQ rows; trackman = TrackMan rows; all = PitchIQ rows plus TrackMan rows whose date is not a
date of any PitchIQ row. In all, a kept TrackMan row whose name equals the name of a PitchIQ row takes the key of the
first PitchIQ row (in input order) with that name (so one pitch is one scorecard and put-away row, not one per source).
Then sort all rows in outing order, then n.

**Outing order (A2a, Drew's ruling 4).** Outings = distinct (date, game). Each PitchIQ game has a logged start and a
planned time:
- logged start: the smallest "id time" among all of the game's events in the input (before any row is dropped), where
  an event id of the form three lowercase letters, "_", then 8 characters of 0-9a-z, then 4 or more characters of
  0-9a-z, has id time = those 8 characters read as a base-36 number (milliseconds). Only id times t with
  day - 86,400,000 <= t < day + 3 x 86,400,000 count, where day = the game's date at 00:00 UTC in milliseconds.
- planned time: the game's `time` when it is "HH:MM" (00:00 to 23:59), else none.
TrackMan outings have neither. Sort the dates; within one date: if there is one outing, it is game 1 of 1 and its
"orderedBy" is null; if there are two or more and every one has a logged start, sort by logged start, then game id
("logged"); else if every one has a planned time, sort by planned time (string), then game id ("planned"); else by game
id ("entered"). Number them gameNo 1, 2, ... with ofDay = how many that date has. Rows are sorted by outing order, then n.

**Windows.** outing = rows of the last outing in that order; last5 = rows of the last five; season = rows with date >=
seasonStart (all rows when seasonStart is null). The order is decided on the rows given (the source's rows), before the
window is cut.

**At-bats.** Walk the window's rows in order; start a new at-bat at the first row, when the game changes, when the
previous row ended an at-bat, or when this row's count is 0-0.

## The outcome of a pitch

- Strike: res is cstrike, whiff, foul or play. Ball: otherwise.
- Negative: hbp; a ball at 3 balls (ball four); in play with contact hard; in play with contact weak -> not negative;
  in play with contact solid or none -> negative when `out` is 1B, 2B, 3B or HR.
- Unknown: in play, `out` missing (null), and contact neither weak nor hard. Its quality can't be told.
- Quality strike: a strike that is not negative and not unknown. Every quality strike % below is
  rate(quality strikes, pitches that are not unknown) over the rows it names.
- Negative (for `lost` and `otherStrikes`): never an unknown row.

## Rates

rate(k, n) = { k, n, pct }, pct = round_half_up(k / n * 1000) / 10 when n >= 10, else null. (JavaScript Math.round:
rounds .5 up toward positive infinity; compute k / n * 1000 in floating point first.) r1(x) = Math.round(x * 10) / 10,
r2(x) = Math.round(x * 100) / 100.

## Outputs (`out/a1_module.json`: a list of { pitcher, source, window, level, now })

`level` is null (no table) or "check" (use `checkLevel` from the raw file). `now` has:

- `summary`: pitches; outings (distinct outings in the window); bf (rows with an at-bat end); k; bb (walk); hbp; hits
  (in play with out 1B/2B/3B/HR); bip (res play); bipWithResult (in play with an out); kPct = rate(k, bf);
  bbPct = rate(bb, bf); kbb = { k, bb, ratio: r2(k/bb) when bf >= 10 and bb > 0 else null, noWalks: bf >= 10 and
  bb == 0 }; strikes; balls; strikePct = rate(strikes, pitches); strikesPerBall = r2(strikes/balls) when pitches >= 10
  and balls > 0 else null.
- `quality`: n (pitches), quality, otherStrikes (strikes that are negative), balls (not unknown), unknown,
  rate = rate(quality, n - unknown), rules = { contact: balls in play, not unknown, with contact; fallback: balls in
  play, not unknown, without; unknown }.
- `zone`: total, located (in-the-zone known), inZone, rate = rate(inZone, located), coveragePct = r1(located/total*100)
  when total >= 10 else null.
- `byCount`: overall = the quality rate above; cells for counts in this order: 0-0, 1-0, 2-0, 3-0, 0-1, 1-1, 2-1, 3-1,
  0-2, 1-2, 2-2, 3-2, each { count, n, quality: quality strike % there (pitches not unknown), strike: rate(strikes there, n), lost:
  negatives there, band }. band: null when the cell's or overall pct is null; d = round(cell pct x 10) - round(overall pct x 10)
  (whole tenths, so no floating-point error); "above" when d >= 50; "below" when d <= -50; else "near". lowest = the count with the smallest non-null quality pct
  (first in the order above on a tie), or null.
- `putAway`: k (rows ending in k); byPitch = one entry per key among those rows { key, pitch, kind, k, share:
  rate(k, total k) } sorted by k descending then name; bySide { L, R, unknown } counts of those rows; where { zone, outside,
  unknown } by in-the-zone yes / no / unknown; twoStrikeAtBats = at-bats with any row at 2 strikes; kRate = rate(of those,
  the ones whose last row ends in k, twoStrikeAtBats).
- `flow`: firstStrike = rate(strikes among each at-bat's first row when that row is at 0-0, number of such rows);
  aheadAfterTwo = among at-bats with 3+ rows whose first row is at 0-0, rate(third row's count is 0-2, those);
  threeBall = { reached: at-bats with any row at 3-0 or 3-1, walked: of those, last row ends in walk, rate }.
- `pressure`: known (rows with a known situation), total (rows), and for normal (all known), runnersOn (any base),
  risp (second or third), twoOuts (outs 2): { n, quality: quality strike % (as above), strike: rate(strikes, n) }.
- `scorecard`: one row per key (order: n descending, then name): { key, pitch, kind, n, usage: rate(n, window pitches),
  strike: rate(strikes, n), whiff: rate(whiffs, swings), swings (whiff, foul, play), quality: quality strike % (as above), k (rows
  ending in k), velo: { n, avg: r1(mean) } of known velocities or null, level: { strike, whiff } from the level table for
  this kind (null when absent), shrunk: { strike: r1((strikes + 20*L)/(n + 20)*100) when L known and n >= 10 else null,
  whiff: the same with whiffs and swings } }. Name and kind are the first row's.
- `command`: total; called (rows with a called cell); both (called and landed); coveragePct = r1(both/total*100) when total >= 10, else null;
  dist = max(|row gap|, |column gap|); onSpot = rate(dist 0, both); within1 = rate(dist <= 1, both); avgMiss = r2(mean
  dist) when both >= 10 else null; missDir { up: row gap < 0, down: row gap > 0, in, away }: for a non-zero column gap,
  "in" when (left-handed hitter and gap > 0) or (otherwise and gap < 0), else "away"; byPitch per key { key, pitch,
  kind, n, onSpot, within1 } sorted by n descending then name.
- `trend`: per outing in the window (outing order) { key: date + "|" + game, date, source (the outing's first row's),
  n, quality: quality strike % (as above), strike: rate(strikes, n), gameNo, ofDay, orderedBy }, where gameNo, ofDay and
  orderedBy are those of the outing order over all the source's rows (not only the window's).
- `window`: the window as given.

Ties in sorts by name use plain string comparison (JavaScript `localeCompare` on these ASCII names).
