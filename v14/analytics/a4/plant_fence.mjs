// A4 (Drew's seventh set, ruling 10): show the import test (web/lib/dash_fetch.test.ts) failing when an A4 import is
// planted in the real tree, in one of A0's fenced files: directly, and through a third file, for every A4 module that
// exists (the shape cards, the perceived-shape read, the fit notes, and the screens under _dash/); and passing with
// nothing planted. Each plant edits real files, runs the test, then puts every byte back (checked by sha256) before the
// next. Writes out/a4_plant.txt.
//   node v14/analytics/a4/plant_fence.mjs
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "../../.."), WEB = path.join(ROOT, "web");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const FENCED = ["web/lib/public_recap.ts", "web/lib/report_pdf.ts"];   // two of A0's 36 (the public recap read; every recap PDF)
const THIRD = "web/lib/zz_plant_third.ts";                            // a new third file (removed after each plant)
// A4f (eighth set, ruling 3): and the read of the record's own shape tag
const MODS = [["shape cards", "shape_cards"], ["perceived-shape read", "perceived"], ["fit notes", "fit_notes"], ["record shape read", "record_shape"]].filter(([, m]) => fs.existsSync(path.join(WEB, "lib", m + ".ts")));
const VIEWS = ["perceived_view", "perceived_actions", "fit_view"].filter((m) => fs.existsSync(path.join(WEB, "app/app/_dash", m + ".tsx")) || fs.existsSync(path.join(WEB, "app/app/_dash", m + ".ts")));
const CASES = [{ name: "nothing planted", edits: {} }];
MODS.forEach(([label, m], i) => {
  const F = FENCED[i % FENCED.length];
  CASES.push({ name: `direct: ${F} imports the ${label} (@/lib/${m})`, edits: { [F]: (s) => `import "@/lib/${m}";\n` + s } });
  CASES.push({ name: `through a third file: ${F} -> zz_plant_third -> ${m}`, edits: { [THIRD]: () => `export * from "./${m}";\n`, [F]: (s) => `import "./zz_plant_third";\n` + s } });
});
VIEWS.forEach((v, i) => {
  const F = FENCED[(i + 1) % FENCED.length];
  CASES.push({ name: `through a third file: ${F} -> zz_plant_third -> _dash/${v}`, edits: { [THIRD]: () => `export * from "@/app/app/_dash/${v}";\n`, [F]: (s) => `import "./zz_plant_third";\n` + s } });
});
const out = [`A4 import-test plants (${new Date().toISOString().slice(0, 10)}): web/lib/dash_fetch.test.ts after each plant, files restored between`, ""];
let ok = true;
for (const c of CASES) {
  const saved = {};
  for (const rel of Object.keys(c.edits)) { const f = path.join(ROOT, rel); saved[rel] = fs.existsSync(f) ? fs.readFileSync(f) : null; }
  try {
    for (const [rel, fn] of Object.entries(c.edits)) { const f = path.join(ROOT, rel); fs.writeFileSync(f, fn(saved[rel] ? saved[rel].toString("utf8") : "")); }
    const r = spawnSync(process.execPath, ["--test", "lib/dash_fetch.test.ts"], { cwd: WEB, encoding: "utf8" });
    const lines = (r.stdout || "").split(/\r?\n/);
    const uniq = [...new Set(lines.filter((l) => /^✖ /.test(l) && !/failing tests/.test(l)).map((l) => l.replace(/ \([\d.]+ms\)$/, "")))];
    const pass = (lines.find((l) => /^ℹ pass/.test(l)) || "").trim(), fail = (lines.find((l) => /^ℹ fail/.test(l)) || "").trim();
    const right = c.name === "nothing planted" ? r.status === 0 : r.status !== 0 && uniq.length > 0;
    ok &&= right;
    out.push(`${right ? "as expected" : "WRONG"}  ${c.name}`, `   exit ${r.status}; ${pass}; ${fail}`, ...uniq.map((l) => `   ${l}`), "");
  } finally {
    for (const [rel, b] of Object.entries(saved)) { const f = path.join(ROOT, rel); if (b === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, b); }
    for (const [rel, b] of Object.entries(saved)) { const f = path.join(ROOT, rel); const now = fs.existsSync(f) ? sha(fs.readFileSync(f)) : null; if (now !== (b === null ? null : sha(b))) { ok = false; out.push(`NOT RESTORED: ${rel}`); } }
  }
}
out.push(ok ? `RESULT: the test fails on every plant (${CASES.length - 1}) and passes with nothing planted; every file restored byte for byte` : "RESULT: FAILED (see above)");
fs.writeFileSync(path.join(here, "out", "a4_plant.txt"), out.join("\n") + "\n");
console.log(out.join("\n"));
process.exit(ok ? 0 : 1);
