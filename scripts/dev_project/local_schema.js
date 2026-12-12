/*
 * Build every migration in supabase/migrations (but 20261112120100_v09_intent, never applied to a project: it waits for
 * Drew's go) in a scratch database and print a count and an md5 per kind of schema item (schema_items.sql), to compare
 * with schema_digest.sql run on the dev project.
 * Run from the repo root: PGURL=postgresql://postgres:postgres@127.0.0.1:54329/postgres node scripts/dev_project/local_schema.js
 */
const { Client } = require("pg");
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const BASE = process.env.PGURL || "postgresql://postgres@localhost:5432/postgres", DB = "pc_dev_schema_compare";
const root = path.join(__dirname, "../..");
(async () => {
  const a = new Client({ connectionString: BASE }); await a.connect();
  await a.query(`drop database if exists ${DB}`); await a.query(`create database ${DB}`); await a.end();
  const u = new URL(BASE); u.pathname = "/" + DB;
  const c = new Client({ connectionString: u.toString() }); await c.connect();
  try {
    await c.query(fs.readFileSync(path.join(root, "supabase/test/auth_stub.sql"), "utf8"));
    const dir = path.join(root, "supabase/migrations");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) if (!f.includes("v09_intent")) await c.query(fs.readFileSync(path.join(dir, f), "utf8"));
    const rows = (await c.query(fs.readFileSync(path.join(__dirname, "schema_items.sql"), "utf8"))).rows.map((x) => x.item);
    const by = {};
    for (const r of rows) (by[r.split(" ")[0]] = by[r.split(" ")[0]] || []).push(r);
    for (const k of Object.keys(by).sort()) {
      const s = by[k].sort((x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y)));
      console.log(k.padEnd(7), String(s.length).padStart(4), crypto.createHash("md5").update(s.join("\n")).digest("hex"));
    }
  } finally {
    await c.end();
    const z = new Client({ connectionString: BASE }); await z.connect(); await z.query(`drop database if exists ${DB}`); await z.end();
  }
})().catch((e) => { console.error(e); process.exit(1); });
