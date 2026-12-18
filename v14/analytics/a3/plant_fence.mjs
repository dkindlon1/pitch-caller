// A3c, Drew's ruling 6 and fifth set, ruling 4: show the import test (web/lib/dash_fetch.test.ts) failing when a Projected
// import is planted in the real tree, directly in a fenced file, through a third file, through a trigger file, and when a
// new path appears between a fenced file and a trigger file; and passing with nothing planted. Each plant edits real files,
// runs the test, then puts every byte back (checked by sha256) before the next. Writes out/a3c_plant.txt.
//   node v14/analytics/a3/plant_fence.mjs
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "../../.."), WEB = path.join(ROOT, "web");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const FENCED = "web/lib/report_fetch.ts";                 // one of A0's 36 (public recap type)
const TRIGGER = "web/app/app/_uploads/actions.ts";        // approved trigger; reached by the fenced uploads page via panels.tsx
const THIRD = "web/lib/zz_plant_third.ts";                // a new third file (removed after each plant)
const CASES = [
  { name: "nothing planted", edits: {} },
  { name: "direct: a fenced file imports the projection", edits: { [FENCED]: (s) => `import "@/lib/projected";\n` + s } },
  { name: "through a third file: fenced -> third -> projected_job", edits: { [THIRD]: () => `export * from "./projected_job";\n`, [FENCED]: (s) => `import "./zz_plant_third";\n` + s } },
  { name: "through a trigger file: the upload actions import the job (fenced uploads page -> panels.tsx -> actions.ts -> store)", edits: { [TRIGGER]: (s) => s.replace(`import { uploadAccess } from "./access";`, `import { uploadAccess } from "./access";\nimport "@/lib/projected_store";`) } },
  { name: "trigger -> third -> job route", edits: { [THIRD]: () => `export { POST } from "@/app/api/projections/run/route";\n`, [TRIGGER]: (s) => s.replace(`import { uploadAccess } from "./access";`, `import { uploadAccess } from "./access";\nimport "@/lib/zz_plant_third";`) } },
  { name: "new path between a fenced file and a trigger file: fenced -> third -> reports route (no Projected import at all)", edits: { [THIRD]: () => `export { GET } from "@/app/api/reports/run/route";\n`, [FENCED]: (s) => `import "./zz_plant_third";\n` + s } },
];
const out = [`A3c import-test plants (${new Date().toISOString().slice(0, 10)}): web/lib/dash_fetch.test.ts after each plant, files restored between`, ""];
let ok = true;
for (const c of CASES) {
  const saved = {};
  for (const rel of Object.keys(c.edits)) { const f = path.join(ROOT, rel); saved[rel] = fs.existsSync(f) ? fs.readFileSync(f) : null; }
  try {
    for (const [rel, fn] of Object.entries(c.edits)) { const f = path.join(ROOT, rel); fs.writeFileSync(f, fn(saved[rel] ? saved[rel].toString("utf8") : "")); }
    const r = spawnSync(process.execPath, ["--test", "lib/dash_fetch.test.ts"], { cwd: WEB, encoding: "utf8" });
    const lines = (r.stdout || "").split(/\r?\n/);
    const failed = lines.filter((l) => /^✖ /.test(l) && !/failing tests/.test(l)).map((l) => l.replace(/ \([\d.]+ms\)$/, ""));
    const uniq = [...new Set(failed)];
    const pass = (lines.find((l) => /^ℹ pass/.test(l)) || "").trim(), fail = (lines.find((l) => /^ℹ fail/.test(l)) || "").trim();
    const expectFail = c.name !== "nothing planted";
    const right = expectFail ? r.status !== 0 && uniq.length > 0 : r.status === 0;
    ok &&= right;
    out.push(`${right ? "as expected" : "WRONG"}  ${c.name}`, `   exit ${r.status}; ${pass}; ${fail}`, ...uniq.map((l) => `   ${l}`), "");
  } finally {
    for (const [rel, b] of Object.entries(saved)) { const f = path.join(ROOT, rel); if (b === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, b); }
    for (const [rel, b] of Object.entries(saved)) { const f = path.join(ROOT, rel); const now = fs.existsSync(f) ? sha(fs.readFileSync(f)) : null; if (now !== (b === null ? null : sha(b))) { ok = false; out.push(`NOT RESTORED: ${rel}`); } }
  }
}
out.push(ok ? "RESULT: the test fails on every plant and passes with nothing planted; every file restored byte for byte" : "RESULT: FAILED (see above)");
fs.writeFileSync(path.join(here, "out", "a3c_plant.txt"), out.join("\n") + "\n");
console.log(out.join("\n"));
process.exit(ok ? 0 : 1);
