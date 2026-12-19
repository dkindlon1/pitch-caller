// A4d (Drew's seventh set, ruling 8): show the wording test (web/lib/fit_notes.test.ts) failing when a bad note is
// planted in the real note file (web/lib/fit_notes.ts), once for each kind of slip, and passing with nothing planted.
// Each plant edits the real file, runs the test, then puts every byte back (checked by sha256). Writes out/a4_note_plant.txt.
//   node v14/analytics/a4/plant_note.mjs
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "../../.."), WEB = path.join(ROOT, "web");
const F = path.join(WEB, "lib/fit_notes.ts");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const ANCHOR = "A riding fastball and a curve that drops straight down often work as a pair";
// each plant swaps the start of one real note for a bad one (the note keeps its closing line unless the plant is about it)
const CASES = [
  ["nothing planted", null],
  ['a banned word ("will")', (s) => s.replace(ANCHOR, "A riding fastball and a curve that drops straight down will work as a pair")],
  ["a number", (s) => s.replace(ANCHOR, "A riding fastball and a 12-6 curve often work as a pair about 70 percent of the time; they")],
  ["grip advice", (s) => s.replace(ANCHOR, "Change his grip on the curve and it often works as a pair with a riding fastball; they")],
  ["arm-slot advice", (s) => s.replace(ANCHOR, "Raise his arm slot and a riding fastball and a curve often work as a pair; they")],
  ["no closing line", (s) => s.replace("so a hitter could be looking at both the top and the bottom of the zone. A coach could talk about which pitch sets up the other. ${CLOSING}", "so a hitter could be looking at both the top and the bottom of the zone. A coach could talk about which pitch sets up the other.")],
  ['"needs to"', (s) => s.replace(ANCHOR, "A riding fastball needs to pair with a curve that drops straight down, and they often work")],
  ["hedged arm-slot advice (review 1)", (s) => s.replace("An over-the-top arm slot often suits a curve: the high release tends to help a curve break from top to bottom.", "He could come more over the top for a sharper curve: the high release tends to help a curve break from top to bottom.")],
  ["velocity in words (review 3)", (s) => s.replace(ANCHOR, "A riding fastball in the high eighties and a curve that drops straight down often work as a pair")],
  ["go over the top (review 3)", (s) => s.replace("An over-the-top arm slot often suits a curve: the high release tends to help a curve break from top to bottom.", "A pitcher could go over the top for a curve: the high release tends to help a curve break from top to bottom.")],
  ["advice as talk (review 5)", (s) => s.replace("A coach could talk about which pitch sets up the other.", "A coach could talk about dropping his arm slot for the curve.")],
  ["a number in a title", (s) => s.replace('title: "Riding fastball and straight-down curve"', 'title: "Riding fastball and a curve, 2 pitches"')],
  // A4f (Drew's eighth set, ruling 4): notes 1 and 4 say "a same-handed hitter"; a named hand put back must fail
  ["a named hand in note 1 (A4f)", (s) => s.replace("the fastball tends to run in on a same-handed hitter", "the fastball tends to run in on a right-handed hitter")],
  ["a named hand in note 4 (A4f)", (s) => s.replace("away from a same-handed hitter.", "away from a left-handed hitter.")],
];
const orig = fs.readFileSync(F), h0 = sha(orig);
const out = [`A4 wording-test plants (${new Date().toISOString().slice(0, 10)}): web/lib/fit_notes.test.ts after each plant in web/lib/fit_notes.ts, the file restored between`, ""];
let ok = true;
for (const [name, fn] of CASES) {
  try {
    if (fn) { const s = fn(orig.toString("utf8")); if (s === orig.toString("utf8")) throw new Error(`plant "${name}" changed nothing`); fs.writeFileSync(F, s); }
    const r = spawnSync(process.execPath, ["--test", "lib/fit_notes.test.ts"], { cwd: WEB, encoding: "utf8" });
    const lines = (r.stdout || "").split(/\r?\n/);
    const why = [...new Set(lines.filter((l) => /^\s+\+\s+['"]/.test(l)).map((l) => l.trim().replace(/^\+\s+/, "")))];
    const pass = (lines.find((l) => /^ℹ pass/.test(l)) || "").trim(), fail = (lines.find((l) => /^ℹ fail/.test(l)) || "").trim();
    const right = fn ? r.status !== 0 : r.status === 0;
    ok &&= right;
    out.push(`${right ? "as expected" : "WRONG"}  ${name}`, `   exit ${r.status}; ${pass}; ${fail}`, ...why.map((l) => `   found: ${l}`), "");
  } finally { fs.writeFileSync(F, orig); }
  if (sha(fs.readFileSync(F)) !== h0) { ok = false; out.push("WRONG  the note file was not restored byte for byte"); break; }
}
out.push(ok ? "RESULT: the wording test fails on every planted note and passes with nothing planted; the note file restored byte for byte" : "RESULT: NOT AS EXPECTED");
fs.mkdirSync(path.join(here, "out"), { recursive: true });
fs.writeFileSync(path.join(here, "out/a4_note_plant.txt"), out.join("\n") + "\n");
console.log(out.join("\n"));
process.exit(ok ? 0 : 1);
