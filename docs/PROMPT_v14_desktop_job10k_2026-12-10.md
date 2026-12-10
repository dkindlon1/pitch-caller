# V1.4 job 10k (round 4, job L4): setup 4 label wording

Written by the loop manager on Dec 10, 2026, from Drew's ruling 3 of Dec 9 (`v14/loop/RULINGS.md`, last section). One
change: the words of setup 4's start sentence. Wording only; no call may change, and the job confirms that by counts.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first; every line holds, including **loop rules A and B** at its end. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), end each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags, production, Supabase, `app/engine.js` or the bundle. This job reads no HS data.
- START = the commit you start from (`git rev-parse HEAD`; expected the loop commit after `17522cbc`, whose engine, tests and contract equal `df92ef14`'s: job E3 stopped and was set back). Save START's engine as
  `"$PITCHIQ_DATA/fits/v14/job10k/engine_old.js"`. Same bundle on both sides.
- Heavy runs in parallel over cores minus 2 (24 cores) with the existing memory guard and fixed seeds; one
  serial-vs-parallel equality check.
- **Loop rule A:** if one of this job's own checks fails, stop, commit what you have, and report. Do not switch approach.
- Plain words. Answer first. If your tool refuses to write a file, return its full text and name the file.

## 1. Drew's ruling (copy exactly into the contract and the report)

> 3. Setup 4 label: change the wording to "Off-speed again: sets up the fastball."

## 2. The change, exactly

`app/engine_v14.js` `START_WORDS[4]` (:665 at df92ef14): `'Good setup pitch: second off-speed in a row sets up the fastball.'`
becomes `'Off-speed again: sets up the fastball.'` (the ruling's words exactly, so the line no longer begins "Good setup
pitch:"; this reading is the loop's, listed under "Decided by the loop", not flagged: no call changes). The
"(he's seen this one)" ending is added the same way as today (`.replace(/\.$/, ...)`, :1209), giving
"Off-speed again: sets up the fastball (he's seen this one)." Nothing else in the engine changes. `CODE_VERSION`
becomes `'engine_v14 job10k (contract rev 20)'` (E3's revision 20 is not on the branch; if E3 restarts it takes the next number).

## 3. Contract (revision 20)

Status line to revision 20; in 6.1a, a note that setup 4's start sentence is "Off-speed again: sets up the fastball."
with Drew's ruling quoted; change-log line "Dec 10 (revision 20, Drew, Dec 9: ruling 3): wording only; no call
changes".

## 4. Tests

Change only the expected strings that hold the old sentence (`app/engine_v14_test.js` about :1855 and :2565) and any
message text that quotes it (about :1896); list each with its reason. Add test 72: on 20,000 random situations, new and
START's engines give the same call, spot, draw, close list and reason line; the label differs only where START's label
is the old setup 4 sentence (with or without the ending), and there the new label is the new sentence with the same
ending. Break it on purpose at least three ways (a typo in the new words; the ending dropped; another setup's sentence
changed) and show each fails a test.

## 5. Pass rules (commit before any number they judge is read)

`v14/job10k/PASS_RULES.md`, committed with the scripts before any measurement: guard 0 failures and tests ALL PASSED
on the final commit; tests 19 and 20 unchanged and passing; bundle hash unchanged; **0 calls changed** (pitch, intent,
spot, draw chances, close list) everywhere measured; every changed label is old setup 4 sentence -> new sentence with
the same ending; no other output field differs except `code_version`. Never change a pass rule after commit.

## 6. Measurements (old = START's engine, new = this job's)

Outputs under `v14/job10k/`. Counts, all old vs new on the same states and seeds:
1. Read-through (job 10e's 42 states as job 10i built them; its new side must equal `v14/job10i/readthrough.json`'s new side) -> `v14/job10k/readthrough.json`, `v14/READTHROUGH_job10k.md`:
   calls changed (expect 0), labels changed with old and new.
2. Whole games, plain and real (job 10e's games): calls changed (expect 0 of each total), labels changed, and how many
   of the changed labels sit on a third-or-later off-speed pitch in a row (the round-2 point the ruling answers).
3. 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 each): calls changed (expect 0), hard rules on all calls, no chase
   pitch at 3-0 or 3-1.

## 7. Report `v14/REPORT_job10k.md`

Answer first: the new sentence; calls changed (plain / real / 3-0 / 3-1 / read-through), each 0
expected; labels changed and where; read-through rows whose label changed (old vs new). Then pass rules; tests changed
and added; breakages; guard and `node app/engine_v14_test.js` output pasted fresh from the final commit; files changed;
"Fixes I made"; "Decided by the loop" (item 1: the ruling's words taken as the whole sentence, without "Good setup
pitch:"; also any measuring script whose old-wording check, e.g. `v14/job10e/readthrough.js:59-61`, no longer matches).

Return: commit ids, the answer section, every changed read-through row, and anything you could not do.
