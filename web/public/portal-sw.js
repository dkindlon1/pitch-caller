// The portal's service worker, for opening the home-screen icon with no signal. It keeps nothing: every page comes from the
// server, and only when the server can't be reached does it send the coach to the game app, which works offline and has its
// own worker (/app/game/sw.js). It never stores a page, signed in or not.
const page = (game) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>No signal · PitchIQ</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c0b0e;color:#ecebe6;font:17px/1.5 system-ui,-apple-system,sans-serif}main{max-width:460px;margin:24px}h1{font-size:1.5rem;margin:0 0 8px}p{color:#c5c7cf}a{color:#ecebe6;display:inline-block;padding:12px 0}</style></head>
<body><main><h1>No signal</h1>${game ? '<p>Your team pages need a signal. The game app works without one.</p><p><a href="/app/game/">Open the game app</a></p><script>location.replace("/app/game/")</script>'
    : '<p>Your team pages need a signal, and the game app isn\'t on this device yet. Connect to Wi-Fi, then try again.</p><p><a href="">Try again</a></p>'}</main></body></html>`;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate" || e.request.method !== "GET" || /^\/app\/game(\/|$)/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(fetch(e.request).catch(async () => new Response(page(!!(await caches.match("/app/game/"))), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } })));
});
