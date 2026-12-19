// A4b, the second check (Drew's seventh set, ruling 2): every perceived shape card maps to a tag the frozen bundle
// accepts, read straight from the bundle file (not from any portal list); every bundle tag has a card; and each card's
// side (arm, glove or none) is the engine's own direction, read from MOVE and MOVE_TAG in app/engine_v14.js's text (the
// engine doesn't export them). Read-only: opens the two frozen files, writes nothing.
//   node v14/analytics/a4/check_cards.mjs        (exit 1 on any mismatch)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const bundle = JSON.parse(readFileSync(join(root, "app/engine_v14_bundle.json"), "utf8"));
const { CARDS } = await import(pathToFileURL(join(root, "web/lib/shape_cards.ts")).href);

let bad = 0;
const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); };

// the bundle's tags, per kind, from its profile rows
const tags = {};
for (const p of bundle.profiles) (tags[p.kind] ||= new Set()).add(p.tag);
const pairs = Object.entries(tags).flatMap(([k, s]) => [...s].map((t) => `${k} ${t}`)).sort();
console.log(`bundle: ${bundle.profiles.length} profile rows, ${pairs.length} kind+tag pairs, ${new Set(bundle.profiles.map((p) => p.tag)).size} different words`);

for (const c of CARDS) {
  if (c.tag === null) say(!(tags[c.kind] && [...tags[c.kind]].some((t) => t === c.word)), `${c.id}: words only, and the bundle has no ${c.kind} tag "${c.word}"`);
  else say(!!tags[c.kind] && tags[c.kind].has(c.tag), `${c.id} -> bundle tag ${c.kind} ${c.tag}`);
}
const covered = new Set(CARDS.filter((c) => c.tag !== null).map((c) => `${c.kind} ${c.tag}`));
for (const p of pairs) say(covered.has(p), `bundle tag ${p} has a card`);
say(covered.size === pairs.length && CARDS.filter((c) => c.tag !== null).length === pairs.length, `one card per bundle tag (${covered.size} of ${pairs.length})`);

// the engine's direction table, from its text: horizontal is MOVE[kind][1], overridden by MOVE_TAG[kind tag][1] when not null
const src = readFileSync(join(root, "app/engine_v14.js"), "utf8");
const lit = (name) => { const m = src.match(new RegExp(`var ${name} = (\\{[\\s\\S]*?\\});`)); if (!m) throw new Error(`no ${name} in the engine`); return Function(`return (${m[1].replace(/\/\/[^\n]*/g, "")})`)(); };
const MOVE = lit("MOVE"), MOVE_TAG = lit("MOVE_TAG");
for (const c of CARDS) {
  const t = c.tag === null ? null : MOVE_TAG[`${c.kind} ${c.tag}`];
  const h = t && t[1] !== null ? t[1] : MOVE[c.kind][1];
  const side = h === "" ? "none" : h;
  say(side === c.side, `${c.id}: side ${c.side} = engine ${side}`);
}
console.log(bad ? `${bad} MISMATCH(ES)` : `all ${CARDS.length} cards match the bundle and the engine`);
process.exit(bad ? 1 : 0);
