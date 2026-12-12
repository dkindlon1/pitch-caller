// V1.4 app hookup H3: run a V1.3 app test against the V1.3 app.
// The shipped app now calls high school and travel games only, with the V1.4 checks (college and pro turned off, the
// strike grades confirmed before the first pitch). The V1.3 code stays in the app, and these tests keep testing it: a
// page that sets window.PC_V13_LEVELS = true before the app loads gets the V1.3 app back exactly (index.src.html,
// V13_TEST). Preloaded with `node -r ./v13_test_mode.js <test>.js` (scripts/test-app.sh names it on each test it applies
// to), or required on the first line of a web test that opens the app, it sets that switch in every browser page the test opens. Pages filled with page.setContent() don't run init
// scripts; none of the tests that use this preload do that. Never used by the app itself.
'use strict';
// the playwright the test itself loads (web/tests use web/node_modules, app tests the root one)
const path = require('path');
// every copy a test can reach (its own folder, the working folder, the repo root, web/), each patched once
const seen = new Set();
const copies = [require.main && require.main.filename ? path.dirname(require.main.filename) : null, process.cwd(), __dirname, path.join(__dirname, '..'), path.join(__dirname, '..', 'web')]
  .filter(Boolean).map((d) => { try { return require.resolve('playwright', { paths: [d] }); } catch (e) { return null; } })
  .filter((f) => f && !seen.has(f) && seen.add(f)).map((f) => require(f));
const tag = () => { window.PC_V13_LEVELS = true; };
function patchContext(ctx) {
  if (ctx.__v13) return ctx;
  ctx.__v13 = ctx.addInitScript(tag);
  const newPage = ctx.newPage.bind(ctx);
  ctx.newPage = async (...a) => { await ctx.__v13; return newPage(...a); };
  return ctx;
}
function patchBrowser(b) {
  const newContext = b.newContext.bind(b);
  b.newContext = async (...a) => { const c = patchContext(await newContext(...a)); await c.__v13; return c; };
  const newPage = b.newPage.bind(b);
  b.newPage = async (...a) => { const p = await newPage(...a); await p.addInitScript(tag); return p; };
  return b;
}
for (const pw of copies) for (const name of ['chromium', 'webkit', 'firefox']) {
  const type = pw[name]; if (!type || type.__v13) continue;
  type.__v13 = true;
  const launch = type.launch.bind(type);
  type.launch = async (...a) => patchBrowser(await launch(...a));
  if (type.launchPersistentContext) { const lpc = type.launchPersistentContext.bind(type); type.launchPersistentContext = async (...a) => { const c = patchContext(await lpc(...a)); await c.__v13; return c; }; }
}
