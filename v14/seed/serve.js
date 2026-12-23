/*
 * Demo world: serve the built site on the LOCAL database for clicking around (no reset, no build, no mail).
 *   node v14/seed/serve.js          -> starts the site at http://localhost:3240 and keeps it running (Ctrl+C stops it)
 *   node v14/seed/serve.js --jobs   -> the same, and runs the app's daily background jobs once after it starts
 *                                      (reports, which also starts projections, and the retention sweep, which only reports while
 *                                      RETENTION_DELETE is off)
 * Refuses a Supabase that is not on 127.0.0.1/localhost. Prints no key, password or connection string.
 */
"use strict";
const L = require("./lib");
const PORT = 3240;

(async () => {
  const st = await L.stack({ reset: false });
  await st.db.end();
  const s = L.site(st, PORT);
  process.on("SIGINT", async () => { await s.stop(); process.exit(0); });
  s.web.on("exit", (c) => { console.log(`site stopped (${c})\n${s.log.slice(-2000)}`); process.exit(1); });
  await s.ready();
  console.log(`site up: ${s.url}  (pid ${s.pid})`);
  if (process.argv.includes("--jobs")) {
    for (const route of ["/api/cron/retention", "/api/reports/run"]) {
      const r = await s.cron(route);
      console.log(`job ${route}: ${r.status} ${JSON.stringify(r.body)} (${r.ms} ms)`);
    }
  }
  setInterval(() => { if (s.log.length > 200000) s.log = s.log.slice(-50000); }, 60000);
})().catch((e) => { console.error(e.message); process.exit(1); });
