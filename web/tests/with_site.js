/*
 * Starts the built site on a port against the local Supabase (or the Firebase bundle, with SITE_IMAGE: serve.js), runs a
 * command against it, and stops it. For the suites that expect a site to be running.
 *   node web/tests/with_site.js 3120 node web/tests/projected_trigger_e2e.mjs
 */
const { spawn, execFileSync } = require("child_process"), path = require("path"), { serve } = require("./serve");
const [port, cmd, ...args] = process.argv.slice(2), ROOT = path.join(__dirname, "../.."), CRON = "cron-secret-for-tests";
(async () => {
  const S = JSON.parse(execFileSync("npx", ["-y", "supabase@2.122.1", "status", "-o", "json"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString());
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(S.API_URL)) throw new Error("refusing to run against a non-local Supabase: " + S.API_URL);
  const web = serve(+port, { SUPABASE_URL: S.API_URL, SUPABASE_PUBLISHABLE_KEY: S.PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY: S.SECRET_KEY, SITE_URL: `http://localhost:${port}`, CRON_SECRET: CRON }, { stdio: "ignore" });
  await web.ready();
  const code = await new Promise((r) => spawn(cmd, args, { cwd: ROOT, stdio: "inherit", env: { ...process.env, CRON_SECRET_TEST: CRON } }).on("exit", r));
  web.kill(); process.exit(code ?? 1);
})().catch((e) => { console.error(e); process.exit(1); });
