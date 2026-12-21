// Demo world S1 spike U3: compare two s1f_dump.mjs outputs table by table (no database). Each row is parsed and written
// again with its keys sorted (the dump sorts keys before ids become labels, so key order can differ), then hashed.
//   node v14/seed/spikes/s1f_compare.mjs <labelA> <labelB>
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [A, B] = process.argv.slice(2);
const load = (l) => JSON.parse(fs.readFileSync(path.join(HERE, "out", `${l}.tables.json`), "utf8")).tables;
const canon = (x) => Array.isArray(x) ? `[${x.map(canon).join(",")}]` : x && typeof x === "object" ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(",")}}` : JSON.stringify(x);
const hash = (rows) => crypto.createHash("sha256").update(rows.map((r) => canon(JSON.parse(r))).sort().join("\n")).digest("hex").slice(0, 16);
const a = load(A), b = load(B);
let same = 0, diff = 0;
console.log(`${"table".padEnd(18)} ${A.padStart(24)} ${B.padStart(24)}  result`);
for (const t of Object.keys(a)) {
  const ha = hash(a[t]), hb = hash(b[t] || []), ok = ha === hb && a[t].length === (b[t] || []).length;
  ok ? same++ : diff++;
  console.log(`${t.padEnd(18)} ${`${a[t].length} ${ha}`.padStart(24)} ${`${(b[t] || []).length} ${hb}`.padStart(24)}  ${ok ? "same" : "DIFFERENT"}`);
}
console.log(`${same} tables the same, ${diff} different`);
