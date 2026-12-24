/*
 * A stand-in for Resend's send API (POST /emails), for the end-to-end tests: it checks the request the way Resend
 * would (a bearer key, a from, one or more to, a subject and a body), keeps each email, and answers with an id.
 * GET /emails lists what it got. An Idempotency-Key works as Resend documents it
 * (https://resend.com/docs/dashboard/emails/idempotency-keys): the same key and the same email answers as before without
 * sending; the same key with a different email is refused, 409 invalid_idempotent_request.
 */
const http = require("http"), crypto = require("crypto");

function start({ port }) {
  // ctl.refuse(mail): true = the service refuses this one (422). ctl.busy: too many at once (429). ctl.broke: it takes it, then answers 502.
  // ctl.badKey = true: the key isn't one of its own (401), as Resend answers a placeholder.
  // ctl.hang: it takes it and never answers.
  // ctl.drop: it never answers and never takes it.
  const inbox = [], keys = new Map(), ctl = { refuse: null, badKey: false, busy: null, broke: null, hang: null, drop: null };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      const json = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
      if (req.method === "GET" && req.url === "/emails") return json(200, inbox);
      if (req.method !== "POST" || req.url !== "/emails") return json(404, { message: "not found" });
      if (!/^Bearer re_/.test(req.headers.authorization || "")) return json(401, { message: "missing API key" });
      if (ctl.badKey) return json(401, { statusCode: 401, name: "validation_error", message: "API key is invalid" });
      let m;
      try { m = JSON.parse(body); } catch { return json(422, { message: "bad JSON" }); }
      if (!m.from || !Array.isArray(m.to) || !m.to.length || !m.subject || !(m.html || m.text)) return json(422, { message: "missing fields" });
      if (ctl.refuse && ctl.refuse(m)) return json(422, { message: `refused ${m.to[0]}` });
      if (ctl.busy && ctl.busy(m)) return json(429, { name: "rate_limit_exceeded", message: "Too many requests" });
      if (ctl.drop && ctl.drop(m)) return;
      const key = req.headers["idempotency-key"], had = key && keys.get(key);
      if (had) return had.body === body ? json(200, { id: had.id }) : json(409, { statusCode: 409, name: "invalid_idempotent_request", message: "Same idempotency key used with a different request payload." });
      const id = crypto.randomUUID();
      if (key) keys.set(key, { body, id });
      inbox.push({ id, key: key || null, ...m, at: Date.now() });
      if (ctl.hang && ctl.hang(m)) return;
      if (ctl.broke && ctl.broke(m)) return json(502, { message: "bad gateway" });
      json(200, { id });
    });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve({ inbox, keys, ctl, close: () => new Promise((r) => { server.close(r); server.closeAllConnections(); }) })));
}
module.exports = { start };
