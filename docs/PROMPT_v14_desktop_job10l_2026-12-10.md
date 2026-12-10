# V1.4 job 10l (round 5, job L5): setup 4 label wording, second version

Written by the loop manager on Dec 10, 2026, from Drew's ruling 4 of Dec 10 (`v14/loop/RULINGS.md`, last section). One
change: the words of setup 4's start sentence, replacing round 4's (job 10k). Wording only; no call may change, and the
job confirms that by counts. Job 10k (`docs/PROMPT_v14_desktop_job10k_2026-12-10.md`, `v14/REPORT_job10k.md`,
`v14/job10k/`) did the same kind of change; reuse its scripts and follow its shape.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first; every line holds, including **loop rules A and B** at its end. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), end each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags, production, Supabase, `app/engine.js` or the bundle. This job reads no HS data.
- START = the commit you start from (`git rev-parse HEAD`; the loop commit after job E3's restart is done). Save START's
  engine as `"$PITCHIQ_DATA/fits/v14/job10l/engine_old.js"`. Same bundle on both sides.
- Heavy runs in parallel over cores minus 2 (24 cores) with the existing memory guard and fixed seeds; one
  serial-vs-parallel equality check.
- **Loop rule A:** if one of this job's own checks fails, stop, commit what you have, and report. Do not switch approach.
- Commit pass rules and scripts before anything that gives a number; no trial runs before that commit.
- Plain words. Answer first. If your tool refuses to write a file, return its full text and name the file.

## 1. Drew's ruling (copy exactly into the contract and the report)

> 4. Setup 4 label: use "Good setup pitch: off-speed again sets up the fastball." This matches the other setup labels
> and replaces the round 4 wording.

## 2. The change, exactly

`app/engine_v14.js` `START_WORDS[4]`: `'Off-speed again: sets up the fastball.'` becomes
`'Good setup pitch: off-speed again sets up the fastball.'` exactly. The "(he's seen this one)" ending is added the
same way as today, giving "Good setup pitch: off-speed again sets up the fastball (he's seen this one)." Nothing else in
the engine changes. `CODE_VERSION` becomes `'engine_v14 job10l (contract rev 22)'` (E3's restart takes revision 21; if
the branch's contract is at another number, take the next one and say so).

## 3. Contract

Next revision (22): status line; the 6.1a note on setup 4's start sentence now gives the new words with Drew's ruling
of Dec 10 quoted (round 4's ruling kept as history, marked replaced); change-log line "Dec 10 (revision 22, Drew, Dec
10: ruling 4): wording only; no call changes".

## 4. Tests

Change only the expected strings and messages that hold round 4's sentence (job 10k changed tests 41, 65, 66 and added
72; see `v14/REPORT_job10k.md` "Tests changed and added"); list each with its reason. Test 72 keeps its purpose: its new
side's expected label becomes the new sentence. Add test 73: on 20,000 random situations (own seed), new and START's
engines give the same output in every field but the label and `code_version`; the label differs only where START's is
round 4's sentence (with or without the ending), and there it is the new sentence with the same ending. Break it on
purpose at least three ways (typo; ending dropped; another setup's sentence changed) and show each fails a test.

## 5. Pass rules (commit before any number they judge is read)

`v14/job10l/PASS_RULES.md`: guard 0 failures and tests ALL PASSED on the final commit; tests 19 and 20 unchanged and
passing; bundle and `app/engine.js` unchanged; **0 calls changed** (pitch, intent, spot, the whole draw) everywhere
measured; every changed label is round 4's sentence -> the new one with the same ending; nothing else differs but
`code_version`; read-through old side = E3's page (`v14/job10j/readthrough.json`, new side), new side = it but for the
rewording. Never change a pass rule after commit.

## 6. Measurements (old = START's engine, new = this job's; same states and seeds)

Outputs under `v14/job10l/`:
1. Read-through (job 10e's 42 states as job 10k built them) -> `v14/job10l/readthrough.json`,
   `v14/READTHROUGH_job10l.md`: calls changed (expect 0), labels changed old vs new.
2. Whole games, plain and real (job 10e's games): calls changed (expect 0 of each total), labels changed.
3. 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 each): calls changed (expect 0), hard rules on all calls, no chase pitch
   at 3-0 or 3-1.
4. E3's two-fastball games (`v14/job10j/games.js` sets): calls changed (expect 0), labels changed.

## 7. Report `v14/REPORT_job10l.md`

Answer first: the new sentence; calls changed (plain / real / 3-0 / 3-1 / read-through / two-fastball games), each 0
expected; labels changed and where; every read-through row whose label or call changed (old vs new, reason line). Then
pass rules; tests changed and added; breakages; guard and `node app/engine_v14_test.js` output pasted fresh from the
final engine commit; files changed; "Fixes I made"; "Decided by the loop".

Return: commit ids, the answer section, every changed read-through row, and anything you could not do.
