// V1.4 solver spike: the iPad twin of v14/spike/proto.py (read its docstring for the design). Matches it to 1e-9.
// It imports V1.3's outcome model (opPrep / opEval: outcomeProbs split so each (pitch, target, count) is prepared once)
// and never edits app/engine.js. Those two are not exported by engine.js today, so this spike loads engine.js's source
// with one extra export line appended at load time (the file on disk is untouched); V1.4 would export them.
// No GPU anywhere: plain Float64Array loops.
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");

function loadEngine() {
  const src = fs.readFileSync(path.join(ROOT, "app", "engine.js"), "utf8");
  const hook = "const api = { __spike: { opPrep, opEval, bandWeight, blockWeight, landBlockCount, comeback, GEO_Q, HEIGHTS, getD: () => D },";
  if (!src.includes("const api = {")) throw new Error("engine.js changed: no api object");
  const m = { exports: {} };
  new Function("module", "exports", "require", src.replace("const api = {", hook))(m, m.exports, require);
  const E = m.exports;
  E.init(JSON.parse(fs.readFileSync(path.join(ROOT, "app", "engine_data.json"), "utf8")));
  return E;
}
const E = loadEngine();
const X = E.__spike, V8 = E.v08;

const GRID = ["up-in", "up-away", "down-in", "down-away", "middle", "down-middle", "chase"], NG = 7;
const TGT = ["zone", "up", "down", "glove", "arm", "up-in", "up-away", "down-in", "down-away", "chase"], NT = 10, T_CHASE = 9;
const AREA = { zone: [0, 1, 2, 3, 4, 5], up: [0, 1, 4], down: [2, 3, 4, 5], in: [0, 2, 4], away: [1, 3, 4] };
const AIM = { zone: [0, 0], up: [0, 4], down: [0, -4], in: [10 / 3, 0], away: [-10 / 3, 0] };
const COUNTS = []; for (let b = 0; b < 4; b++) for (let k = 0; k < 3; k++) COUNTS.push([b, k]);
const ORDER = [...Array(12).keys()].sort((i, j) => (-(COUNTS[i][0] + COUNTS[i][1]) + (COUNTS[j][0] + COUNTS[j][1])) || i - j);
const noChase = (b, k) => (b === 3 && k === 0) || (b === 3 && k === 1) || (b === 2 && k === 2);
const SHARP = { low: 1 / 0.03, mid: 1 / 0.010, high: 1 / 0.003 };
const ALPHA = 0.5, W0 = 6.0, TOL = 1e-10, MAXIT = 3000, ETA0 = 0.5, ETA_MIN = 0.02;
const MISS_SRC = { mlb: "MLB", hs: "A", travel: "A", college: "A", college_d1: "A", college_d2: "A", college_d3: "A" };
const USE_SRC = { mlb: "MLB", hs: "HS", travel: "HS", college: "A", college_d1: "A", college_d2: "A", college_d3: "A" };
const KIND4 = { FB: "FB", SI: "FB", FC: "FB", SL: "SL", CB: "CB", CH: "CH" };
const now = () => Number(process.hrtime.bigint()) / 1e6;

function dataDir() { return path.join(process.env.PITCHIQ_DATA || "C:\\dev\\pitchiq-data-final", "fits", "v14"); }
function loadData(d) {
  d = d || dataDir();
  const ms = JSON.parse(fs.readFileSync(path.join(d, "miss_spread_inferred_v14.json"), "utf8"));
  const us = JSON.parse(fs.readFileSync(path.join(d, "usage_by_count_v14.json"), "utf8"));
  const sig = {};
  for (const c of ms.cells) sig[`${c.level}|${c.kind}|${c.tier}`] = [c.sx_in, c.sz_in];
  const prior = {};
  for (const lv of ["MLB", "A", "HS"]) for (const [cnt, r] of Object.entries(us.levels[lv].all)) {
    const ks = r.kind_share, v = [ks.Fastball, ks.Curveball + ks.Slider, ks["Change-Up"]], t = v[0] + v[1] + v[2];
    prior[`${lv}|${cnt}`] = [v[0] / t, v[1] / t, v[2] / t];
  }
  return { sig, prior };
}
const cls3 = (k) => (k === "FB" || k === "SI" || k === "FC") ? 0 : (k === "SL" || k === "CB") ? 1 : 2;
const tier = (c) => c <= 2 ? "low command" : c === 3 ? "mid command" : "high command";
const rep = (s, o) => Object.assign({}, s, o);

// ============================================================================================== per-arsenal prep
function Prep(ars, s, data) {
  E.resolveSpeeds(ars);
  const n = ars.length, P = { ars, n, level: s.level, same: s.same_side };
  P.cls = ars.map((p) => cls3(p.kind));
  P.present = [...new Set(P.cls)].sort((a, b) => a - b);
  P.sits = []; for (const p of ars) for (const j of X.HEIGHTS) P.sits.push([p.name, j]);
  P.S = P.sits.length; P.A = n * NT;
  P.W = new Float64Array(n * NT * NG);
  const [glove, arm] = s.same_side ? ["away", "in"] : ["in", "away"];
  P.aim_sd = [];
  for (let i = 0; i < n; i++) {
    const p = ars[i], [sx, sz] = data.sig[`${MISS_SRC[s.level]}|${KIND4[p.kind]}|${tier(p.command)}`];
    P.aim_sd.push([sx, sz]);
    for (let t = 0; t < NT; t++) {
      const o = (i * NT + t) * NG;
      if (t >= 5) { P.W[o + GRID.indexOf(TGT[t])] = 1.0; continue; }
      const key = TGT[t] === "glove" ? glove : TGT[t] === "arm" ? arm : TGT[t];
      const [mx, mz] = AIM[key], w = new Float64Array(NG);
      for (const g of AREA[key]) { const [gx, gz] = X.GEO_Q[GRID[g]]; w[g] = Math.exp(-0.5 * (((gx - mx) / sx) ** 2 + ((gz - mz) / sz) ** 2)); }
      let tot = 0; for (let g = 0; g < NG; g++) tot += w[g];
      for (let g = 0; g < NG; g++) { w[g] /= tot; if (w[g] < 0.01) w[g] = 0.0; }
      tot = 0; for (let g = 0; g < NG; g++) tot += w[g];
      for (let g = 0; g < NG; g++) P.W[o + g] = w[g] / tot;
    }
  }
  return P;
}
const tableSit = (s, b, k) => rep(s, { balls: b, strikes: k, last: null, pa_log: [], usage_this_count: {}, usage_by_call: {} });

// ============================================================================================== outcome fill
// grid cells Pg[((i * NG + g) * S + kk) * 6 + o], IPg[(i * NG + g) * S + kk]; each V1.3 call made exactly once
function fillCount(P, sc, Pg, IPg) {
  const ars = P.ars, b = sc.balls, k = sc.strikes, S = P.S;
  const sits = P.sits.map(([nm, j]) => ["pure", nm, j]);
  for (let i = 0; i < P.n; i++) {
    const p = ars[i];
    for (let g = 0; g < NG; g++) {
      const q = GRID[g];
      if (q === "chase" && noChase(b, k)) continue;
      const ipv = ["weak", "solid", "hard"].map((c) => V8.inPlayValueTyped(c, p, q, sc));
      const pr = X.opPrep(p, q, sc, ars, null, true);
      for (let kk = 0; kk < S; kk++) {
        const o = X.opEval(pr, p, q, sc, ars, sits[kk]);
        const c = ((i * NG + g) * S + kk) * 6;
        Pg[c] = o.ball; Pg[c + 1] = o.wp_ball; Pg[c + 2] = o.hbp; Pg[c + 3] = o.cstrike; Pg[c + 4] = o.whiff; Pg[c + 5] = o.foul;
        IPg[(i * NG + g) * S + kk] = o.weak * ipv[0] + o.solid * ipv[1] + o.hard * ipv[2];
      }
    }
  }
}
// grid -> calls: Pc[(a * S + kk) * 6 + o], IPc[a * S + kk]
function toCalls(P, Pg, IPg, Pc, IPc, offP = 0, offI = 0) {
  const S = P.S;
  for (let i = 0; i < P.n; i++) for (let t = 0; t < NT; t++) {
    const a = i * NT + t;
    for (let g = 0; g < NG; g++) {
      const w = P.W[(i * NT + t) * NG + g];
      if (w === 0.0) continue;
      const gp = (i * NG + g) * S;
      for (let kk = 0; kk < S; kk++) {
        const dst = offP + (a * S + kk) * 6, src = (gp + kk) * 6;
        for (let o = 0; o < 6; o++) Pc[dst + o] += w * Pg[src + o];
        IPc[offI + a * S + kk] += w * IPg[gp + kk];
      }
    }
  }
}
function fill(P, s, buf) {
  const S = P.S, A = P.A;
  const Pc = buf && buf.Pc ? buf.Pc.fill(0) : new Float64Array(12 * A * S * 6);
  const IPc = buf && buf.IPc ? buf.IPc.fill(0) : new Float64Array(12 * A * S);
  const Pg = buf && buf.Pg ? buf.Pg : new Float64Array(P.n * NG * S * 6), IPg = buf && buf.IPg ? buf.IPg : new Float64Array(P.n * NG * S);
  for (let ci = 0; ci < 12; ci++) {
    Pg.fill(0); IPg.fill(0);
    fillCount(P, tableSit(s, COUNTS[ci][0], COUNTS[ci][1]), Pg, IPg);
    toCalls(P, Pg, IPg, Pc, IPc, ci * A * S * 6, ci * A * S);
  }
  return { Pc, IPc, Pg, IPg };
}
function ends(s) {
  const o = s.outs, B = s.bases;
  const walkEnd = (bases, runs) => { const [b1, b2, b3] = bases; return V8.vEnd(s, o, [true, b1 || b2, b3 || (b1 && b2)], runs + ((b1 && b2 && b3) ? 1 : 0)); };
  const nb = [false, B[0], B[1]], r = B[2] ? 1 : 0;
  return { base: V8.vEnd(s, o, B, 0), walk0: walkEnd(B, 0), wp_walk: walkEnd(nb, r), wp_shift: V8.vEnd(s, o, nb, r), k_end: V8.vEnd(s, o + 1, B, 0) };
}

// ============================================================================================== limits
function sureBeats(sa, na, sb, nb) {
  const ma = (1 + sa) / (2 + na), mb = (1 + sb) / (2 + nb);
  const va = ma * (1 - ma) / (3 + na), vb = mb * (1 - mb) / (3 + nb);
  return E.v12.geoNcdf((ma - mb) / Math.sqrt(va + vb));
}
function today(p, s) {
  const rec = (s.landing_today || {})[p.name];
  if (rec === undefined || rec === null) return [0, 0];
  const [st, , n] = E.landingTriple(p, rec);
  return [st, n];
}
function limits(P, sc, exclude) {
  const ars = P.ars, b = sc.balls, k = sc.strikes;
  let wp = ars.map((p) => X.bandWeight(p, sc));
  if (Math.max(...wp) === 0) {
    let best = 0; for (let i = 1; i < P.n; i++) if (ars[i].conf > ars[best].conf) best = i;
    wp = wp.map((_, i) => (i === best ? 1.0 : 0.0));
  }
  if (sc.landing_today && Object.keys(sc.landing_today).length && X.landBlockCount(sc)) {
    const nw = ars.map((p, i) => wp[i] * (X.comeback(p, sc) ? 1.0 : 1.0 - X.blockWeight(p, sc)));
    if (Math.max(...nw) > 0) wp = nw;
  }
  const ex = new Set((exclude || []).map((x) => (typeof x === "string" ? x : x[0])));
  wp = ars.map((p, i) => (ex.has(p.name) ? 0.0 : wp[i]));
  let lean = null;
  if (b === 3 && k === 0 && P.cls.includes(0)) {
    const fb = E.primaryFb(ars), [sf, nf] = today(fb, sc);
    lean = {};
    for (let i = 0; i < P.n; i++) if (P.cls[i] !== 0) {
      const [sa, na] = today(ars[i], sc), pr = sureBeats(sa, na, sf, nf), lam = Math.min(1, Math.max(0, (pr - 0.5) / 0.3));
      lean[ars[i].name] = [pr, lam]; wp[i] *= lam;
    }
  }
  if (Math.max(...wp) === 0) throw new Error("no allowed call");
  const w = new Float64Array(P.A), nc = noChase(b, k);
  for (let i = 0; i < P.n; i++) for (let t = 0; t < NT; t++) w[i * NT + t] = (t === T_CHASE && nc) ? 0.0 : wp[i];
  return { w, info: { pitch_w: wp, lean30: lean } };
}

// ============================================================================================== the count game
// M0[A*S] (row a), F (2-strike foul) or null. Same arithmetic order as proto.py.
function solveGame(M0, F, w, clsCall, bcls, lam, T, S, pi0, V0) {
  const idx = []; for (let a = 0; a < w.length; a++) if (w[a] > 0) idx.push(a);
  const m = idx.length, cl = idx.map((a) => clsCall[a]);
  const pres = [...new Set(cl)].sort((x, y) => x - y);
  let bb = [0, 0, 0]; for (const c of pres) bb[c] = bcls[c];
  const tb = bb[0] + bb[1] + bb[2];
  bb = tb > 0 ? bb.map((x) => x / tb) : [0, 1, 2].map((c) => (pres.includes(c) ? 1 / pres.length : 0));
  const ncl = [0, 0, 0]; for (const c of cl) ncl[c] += 1;
  let pi = new Float64Array(m);
  let s0 = 0; if (pi0) for (const a of idx) s0 += pi0[a];
  if (pi0 && s0 > 0) for (let j = 0; j < m; j++) pi[j] = pi0[idx[j]] / s0;
  else { let sw = 0; for (const a of idx) sw += w[a]; for (let j = 0; j < m; j++) pi[j] = w[idx[j]] / sw; }
  let V;
  if (V0 !== undefined && V0 !== null) V = V0;
  else { V = 0; for (let j = 0; j < m; j++) { let r = 0; for (let kk = 0; kk < S; kk++) r += M0[idx[j] * S + kk]; V += pi[j] * (r / S); } }
  let partAll = true; for (const a of idx) if (!(w[a] < 1.0)) { partAll = false; break; }
  let eta = ETA0, prev = Infinity, it = 0, conv = false, d = Infinity;
  const M = new Float64Array(m * S), q = new Float64Array(m), U = new Float64Array(S), sg = new Float64Array(S).fill(1 / S);
  const C = new Float64Array(m), pn = new Float64Array(m);
  for (it = 1; it <= MAXIT; it++) {
    for (let j = 0; j < m; j++) { const a = idx[j]; for (let kk = 0; kk < S; kk++) M[j * S + kk] = F ? M0[a * S + kk] + F[a * S + kk] * V : M0[a * S + kk]; }
    const pc = [0, 0, 0]; for (let j = 0; j < m; j++) pc[cl[j]] += pi[j];
    for (let j = 0; j < m; j++) { const c = cl[j]; q[j] = pc[c] > 0 ? pi[j] / pc[c] * (ALPHA * pc[c] + (1 - ALPHA) * bb[c]) : (1 - ALPHA) * bb[c] / ncl[c]; }
    U.fill(0); for (let j = 0; j < m; j++) { const qj = q[j]; for (let kk = 0; kk < S; kk++) U[kk] += qj * M[j * S + kk]; }
    let um = -Infinity; for (let kk = 0; kk < S; kk++) if (U[kk] > um) um = U[kk];
    let zs = 0; for (let kk = 0; kk < S; kk++) { sg[kk] = Math.exp(lam * (U[kk] - um)); zs += sg[kk]; }
    for (let kk = 0; kk < S; kk++) sg[kk] /= zs;
    let cm = Infinity;
    for (let j = 0; j < m; j++) { let r = 0; for (let kk = 0; kk < S; kk++) r += M[j * S + kk] * sg[kk]; C[j] = r; if (r < cm) cm = r; }
    let fs = 0; for (let j = 0; j < m; j++) { pn[j] = Math.exp(-(C[j] - cm) / T); fs += pn[j]; }
    for (let j = 0; j < m; j++) pn[j] /= fs;   // the free mix
    if (partAll) {
      let ps = 0; for (let j = 0; j < m; j++) { pn[j] = w[idx[j]] * pn[j]; ps += pn[j]; }
      for (let j = 0; j < m; j++) pn[j] /= ps;
    } else {   // a limited pitch keeps w x its free share; the rest share what's left
      let fixed = 0, free = 0;
      for (let j = 0; j < m; j++) { if (w[idx[j]] < 1.0) fixed += w[idx[j]] * pn[j]; else free += pn[j]; }
      const sc = (1.0 - fixed) / free;
      for (let j = 0; j < m; j++) pn[j] = w[idx[j]] < 1.0 ? w[idx[j]] * pn[j] : pn[j] * sc;
    }
    let Vn = 0; for (let j = 0; j < m; j++) Vn += pn[j] * C[j];
    d = Math.abs(Vn - V); for (let j = 0; j < m; j++) d = Math.max(d, Math.abs(pn[j] - pi[j]));
    if (d > prev) eta = Math.max(ETA_MIN, eta * 0.5);
    prev = d;
    for (let j = 0; j < m; j++) pi[j] = (1 - eta) * pi[j] + eta * pn[j];
    V = (1 - eta) * V + eta * Vn;
    if (d < TOL) { conv = true; break; }
  }
  if (it > MAXIT) it = MAXIT;
  const full = new Float64Array(w.length); for (let j = 0; j < m; j++) full[idx[j]] = pi[j];
  return { pi: full, sigma: sg, V, it, conv, resid: d };
}
function belief(prior, seen) { const n = seen[0] + seen[1] + seen[2]; return [0, 1, 2].map((c) => (W0 * prior[c] + seen[c]) / (W0 + n)); }
function compositions(n, present) {
  const out = [];
  const rec = (i, left, cur) => {
    if (i === present.length - 1) { const v = [0, 0, 0]; present.forEach((c, j) => { v[c] = j < cur.length ? cur[j] : left; }); out.push(v); return; }
    for (let x = left; x >= 0; x--) rec(i + 1, left - x, cur.concat([x]));
  };
  rec(0, n, []);
  return out;
}
function project(seen, n, present) {
  const tot = seen[0] + seen[1] + seen[2];
  if (tot === n) return seen.slice();
  if (tot === 0) return n ? compositions(n, present)[0] : [0, 0, 0];
  const raw = seen.map((x) => x * n / tot), v = raw.map(Math.floor);
  const left = n - (v[0] + v[1] + v[2]);
  const order = [0, 1, 2].sort((a, b) => (-(raw[a] - v[a]) + (raw[b] - v[b])) || a - b);
  for (const c of order.slice(0, left)) v[c] += 1;
  return v;
}
const skey = (ci, st) => ci + ":" + st.join(",");

function Ctx(P, s, data, exclude, buf) {
  const c = { P, s, data, exclude: exclude || [] };
  const t0 = now();
  const f = fill(P, s, buf);
  c.Pc = f.Pc; c.IPc = f.IPc; c.buf = f;
  c.t_fill = now() - t0;
  c.end = ends(s);
  c.clsCall = new Int32Array(P.A); for (let a = 0; a < P.A; a++) c.clsCall[a] = P.cls[Math.floor(a / NT)];
  c.W = []; c.T = []; c.prior = [];
  for (const [b, k] of COUNTS) {
    const sc = tableSit(s, b, k);
    c.W.push(limits(P, sc, c.exclude).w);
    c.T.push(V8.temperature(P.ars, sc));
    c.prior.push(data.prior[`${USE_SRC[s.level]}|${b}-${k}`]);
  }
  return c;
}
function buildM(c, ci, Pc, IPc, offP, offI, nextV) {
  const [b, k] = COUNTS[ci], E_ = c.end, A = c.P.A, S = c.P.S;
  const M0 = new Float64Array(A * S), F = k === 2 ? new Float64Array(A * S) : null;
  for (let a = 0; a < A; a++) {
    const cl = c.clsCall[a];
    let vb, vw, vk, vf = 0;
    if (b + 1 === 4) { vb = E_.walk0; vw = E_.wp_walk; } else { const tb = nextV(3 * (b + 1) + k, cl); vb = tb; vw = tb + E_.wp_shift - E_.base; }
    if (k + 1 === 3) vk = E_.k_end; else { vk = nextV(3 * b + k + 1, cl); vf = vk; }
    for (let kk = 0; kk < S; kk++) {
      const p = offP + (a * S + kk) * 6;
      let m = Pc[p] * vb + Pc[p + 1] * vw + Pc[p + 2] * E_.walk0 + (Pc[p + 3] + Pc[p + 4]) * vk + IPc[offI + a * S + kk];
      if (k < 2) m = m + Pc[p + 5] * vf; else F[a * S + kk] = Pc[p + 5];
      M0[a * S + kk] = m;
    }
  }
  return [M0, F];
}
function solveTable(c, sharp, option, warm) {
  const P = c.P, lam = SHARP[sharp] / E.runScale(c.s.level), V = {}, PI = {}, stats = [];
  const A = P.A, S = P.S;
  for (const ci of ORDER) {
    const [b, k] = COUNTS[ci];
    const states = option === "a" ? [[0, 0, 0]] : compositions(b + k, P.present);
    for (const st of states) {
      const nextV = option === "a" ? (ci2) => V[skey(ci2, [0, 0, 0])] : (ci2, cl) => { const v = st.slice(); v[cl] += 1; return V[skey(ci2, v)]; };
      const [M0, F] = buildM(c, ci, c.Pc, c.IPc, ci * A * S * 6, ci * A * S, nextV);
      const bc = option === "b" ? belief(c.prior[ci], st) : c.prior[ci].slice();
      const key = skey(ci, st);
      const r = solveGame(M0, F, c.W[ci], c.clsCall, bc, lam, c.T[ci], S, warm ? warm.PI[key] : null, warm ? warm.V[key] : null);
      V[key] = r.V; PI[key] = r.pi; stats.push([ci, st, r.it, r.conv, r.resid]);
    }
  }
  return { V, PI, stats, option, sharp, lam };
}
function firstCall(c, tab, s, seen, exclude) {
  seen = seen || [0, 0, 0];
  const P = c.P, b = s.balls, k = s.strikes, ci = 3 * b + k, S = P.S;
  const Pg = new Float64Array(P.n * NG * S * 6), IPg = new Float64Array(P.n * NG * S);
  fillCount(P, s, Pg, IPg);
  const Pc = new Float64Array(P.A * S * 6), IPc = new Float64Array(P.A * S);
  toCalls(P, Pg, IPg, Pc, IPc);
  let nextV, key;
  if (tab.option === "a") { nextV = (ci2) => tab.V[skey(ci2, [0, 0, 0])]; key = skey(ci, [0, 0, 0]); }
  else { const base = project(seen.slice(), b + k, P.present); nextV = (ci2, cl) => { const v = base.slice(); v[cl] += 1; return tab.V[skey(ci2, v)]; }; key = skey(ci, base); }
  const [M0, F] = buildM(c, ci, Pc, IPc, 0, 0, nextV);
  const { w, info } = limits(P, s, exclude === undefined || exclude === null ? c.exclude : exclude);
  const r = solveGame(M0, F, w, c.clsCall, belief(c.prior[ci], seen), tab.lam, V8.temperature(P.ars, s), S, tab.PI[key], tab.V[key]);
  r.w = w; r.info = info;
  return r;
}
function mixList(P, pi, top) {
  const out = []; for (let a = 0; a < P.A; a++) if (pi[a] > 0) out.push([P.ars[Math.floor(a / NT)].name, TGT[a % NT], pi[a]]);
  out.sort((x, y) => y[2] - x[2]);
  return top ? out.slice(0, top) : out;
}

// ============================================================================================== timing states
const KINDS = [["Fastball", "FB", "rides", 86], ["Slider", "SL", "tight", 78], ["Changeup", "CH", "fade", 78],
  ["Curveball", "CB", "12-6", 72], ["Sinker", "SI", "run", 85], ["Cutter", "FC", "hard", 83], ["Splitter", "CH", "split", 80],
  ["Sweeper", "SL", "sweeper", 76]];
function worstState(n, level, outs = 1, bases = [false, false, false]) {
  const cut = X.getD().LEVEL[level].cutoff;
  const ars = KINDS.slice(0, n).map(([name, kind, shape, velo], i) => E.Pitch({ name, kind, grade: 3, command: 3, conf: i % 2 ? cut - 0.05 : 0.8, shape, velo }));
  const landing = {}; for (const p of ars) landing[p.name] = [3, 9];
  const s = E.Situation({ balls: 0, strikes: 0, outs, bases, level, inning: 6, margin: 0, landing_today: landing, timing: { FB: 0.6 } });
  return [ars, s];
}

module.exports = { E, X, GRID, TGT, NT, NG, COUNTS, ORDER, SHARP, loadData, Prep, Ctx, fill, fillCount, toCalls, limits, solveGame,
  solveTable, firstCall, mixList, worstState, belief, compositions, project, skey, now, rep, cls3 };
