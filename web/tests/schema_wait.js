/*
 * TEST SETUP ONLY (pre-launch fixes F2, Drew's ruling 2, Dec 20, 2026). Right after `supabase db reset` the API
 * (PostgREST) can still be reloading its schema cache, and a call then fails with PGRST202 "Could not find the function
 * ... in the schema cache" (the merge pass saw it once: merge_ready/M3/D_seed_da_alone_2.txt). waitForSchema polls the
 * API's root description, which lists every function the API has in its cache (as /rpc/<name>), until all the named
 * functions are there, or stops with a clear message after timeoutMs. Local only: it refuses any other address.
 *   const { waitForSchema } = require("./schema_wait.js");
 *   await waitForSchema(API_URL, SECRET_KEY, ["pc_create_org", ...]);
 */
const local = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForSchema(api, key, names, { timeoutMs = 60000, everyMs = 500, log = console.log } = {}) {
  if (!local(api)) throw new Error("waitForSchema: local Supabase only, refusing " + api);
  const t0 = Date.now();
  let tries = 0, missing = names.slice(), last = "";
  while (true) {
    tries++;
    try {
      const res = await fetch(api + "/rest/v1/", { headers: { apikey: key, authorization: `Bearer ${key}`, accept: "application/openapi+json" } });
      if (res.ok) {
        const paths = Object.keys((await res.json()).paths || {});
        missing = names.filter((n) => !paths.includes("/rpc/" + n));
        last = missing.length ? `missing ${missing.join(", ")}` : "";
      } else last = `the API answered ${res.status}`;
    } catch (e) { last = `the API didn't answer (${e.message})`; }
    const ms = Date.now() - t0;
    if (!last) { log(`(schema cache ready: ${names.length} functions found after ${tries} ${tries === 1 ? "try" : "tries"}, ${ms} ms)`); return { tries, ms }; }
    if (tries === 1) log(`(waiting for the API's schema cache: ${last})`);
    if (ms >= timeoutMs) {
      throw new Error(`the API's schema cache didn't catch up within ${Math.round(timeoutMs / 1000)} s after the reset (${tries} tries; ${last}). ` +
        "Check the local Supabase is running (npx supabase status), then run the seed again.");
    }
    await wait(everyMs);
  }
}
module.exports = { waitForSchema };
