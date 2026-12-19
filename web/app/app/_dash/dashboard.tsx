import "server-only";
import { teamToday } from "@/lib/team";
import Link from "next/link";
import "./dash.css";
import { getServerSupabase } from "@/lib/supabase/server";
import type { SB } from "@/lib/report_fetch";
import { LEVEL_AVG } from "@/lib/report_data";
import { dashRows, movementDots, historyUploads, versionMarks, type DashPitch } from "@/lib/dash_fetch";
import { history } from "@/lib/dash_history";
import { Versions, PitchSheet, type Ctx } from "./history_view";
import { ReturnFocus } from "./Sheet";
import { loadProjected } from "@/lib/projected_view";
import { ProjectedCard, ProjectedHow } from "./projected_card";
import { loadPerceived, pitchShape, slotView, fitPlayersSee } from "@/lib/perceived";
import { fitVisible, type FitPitch } from "@/lib/fit_notes";
import { FitCard } from "./fit_view";
import { v11Pitch } from "@/lib/engine_server";
import { recordTag, fitShape } from "@/lib/record_shape";
import { WordsCard, ShapeSection, ArsenalWords, shapeMsg, type WordsCtx } from "./perceived_view";
import { now, pickSource, scorecard, inWindow, moveWindow, QUALITY_WORDS, type MoveWindow, type Now, type TrendRow, type Window } from "@/lib/dash_now";
import type { Rate } from "@/lib/stats";
import type { UploadAccess } from "../_uploads/access";

// The pitcher dashboard (analytics job A1): the Now half only. Everything on it is measured from his own pitches (solid);
// the only dashed things are the level-average marks (public level data) and "not enough yet" (under 10). The window
// and the source are links (?w=, ?src=), so they change the numbers and nothing else. Private: the page asks with the
// signed-in person's own session (uploadAccess first: his own pitcher, or a coach on his team), and nothing here is
// read by the recap, the share link, the PDFs, the exports or the emails (lib/dash_fetch.test.ts checks it).
type SP = Record<string, string | string[] | undefined>;
const KINDS6 = ["FB", "SI", "FC", "SL", "CB", "CH"];
const kindVar = (k: string) => `var(--p-${KINDS6.includes(k) ? k.toLowerCase() : "fb"})`;
const kindCls = (k: string) => `k-${KINDS6.includes(k) ? k : "FB"}`;
const WIN: { k: Window["kind"]; label: string }[] = [{ k: "outing", label: "This outing" }, { k: "last5", label: "Last 5" }, { k: "season", label: "Season" }];
const SRC = ["all", "pitchiq", "trackman"] as const;
const pct = (r: Rate) => (r.pct === null ? null : Math.round(r.pct));
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const day = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")) : d);

export async function Dashboard({ a, sp }: { a: UploadAccess; sp: SP }) {
  const t = a.team.team_id, pid = a.pitcher.id;
  const w = WIN.find((x) => x.k === sp.w)?.k || "season";
  const src = SRC.find((s) => s === sp.src) || "all";
  const sb = (await getServerSupabase()) as unknown as SB;   // the signed-in person's own session, never the server key
  const pitches = (a.pitcher.pitches || []) as unknown as DashPitch[];
  const [d, dots, ups, mk, proj, P, fitSee] = await Promise.all([dashRows(sb, t, { id: pid, hand: a.pitcher.hand, pitches }, a.asPlayer ? "player" : "staff"), movementDots(sb, t, pid),
    historyUploads(sb, t, pid), versionMarks(sb, t, pid),
    // A3e: Projected, read from the job's cache only (HS/travel, a team that is switched on; a player sees it only when
    // the team switch is on)
    loadProjected(sb, t, a.team.level, pid, a.asPlayer, a.team.active),
    // A4: his perceived shapes and arm slot (portal only; the read rule decides who sees them)
    loadPerceived(sb, t, pid),
    // A4d: fit notes are for coaches always, for him and his parent only with the team switch on (HS and travel only)
    fitVisible(a.team.level, false, true, a.team.active) ? fitPlayersSee(sb, t, a.asPlayer) : Promise.resolve(false)]);
  const win: Window = { kind: w, seasonStart: d.seasonStart };
  const rows = pickSource(d.piq, d.tm, src);
  const N = now(rows, win);
  const shown = inWindow(rows, win);
  // the arsenal's cards: one per pitch name, PitchIQ-called and TrackMan together (the scorecard groups by its key)
  const cards = scorecard(rows.map((r) => ({ ...r, key: r.pitch })), win);
  const lvl = a.team.level ? LEVEL_AVG[a.team.level] : undefined;
  const href = (k: string, v: string) => {
    const q = new URLSearchParams();
    const ww = k === "w" ? v : w, ss = k === "src" ? v : src;
    if (ww !== "season") q.set("w", ww);
    if (ss !== "all") q.set("src", ss);
    const s = q.toString();
    return `${a.base}/dashboard${s ? "?" + s : ""}`;
  };
  const lastO = w === "outing" && N.trend.length ? N.trend[N.trend.length - 1] : null;
  const title = w === "season" ? "Season so far" : w === "last5" ? "Last 5 outings" : lastO ? `This outing, ${day(lastO.date)}${lastO.ofDay > 1 ? `, Game ${lastO.gameNo}` : ""}` : "This outing";
  const outs = { piq: new Set(shown.filter((r) => r.source === "pitchiq").map((r) => r.game)).size, tm: new Set(shown.filter((r) => r.source === "trackman").map((r) => r.game)).size };
  const counts = { all: pickSource(d.piq, d.tm, "all").length, pitchiq: d.piq.length, trackman: d.tm.length };
  const grade = (name: string) => (a.pitcher.pitches || []).find((p) => p.name === name)?.grade;
  // History (A2): versions and shape over time, from every game row (any window, any source: a version is its own span)
  const H = history(pitches.filter((p) => p.id && p.name).map((p) => ({ id: String(p.id), name: String(p.name), kind: String(p.kind || "FB"), type: (p as { type?: string | null }).type ?? null })), ups, mk.marks, pickSource(d.piq, d.tm, "all"));
  const one = (k: string) => { const v = sp[k]; return typeof v === "string" ? v : undefined; };
  const keep = () => { const q = new URLSearchParams(); if (w !== "season") q.set("w", w); if (src !== "all") q.set("src", src); return q; };
  const closeQ = keep().toString();
  const ctx: Ctx = { base: a.base, team: t, pitcher: pid, edit: a.edit, ready: mk.ready, w, src,
    hrefPitch: (id) => { const q = keep(); q.set("pitch", id); return `${a.base}/dashboard?${q.toString()}`; }, closeHref: `${a.base}/dashboard${closeQ ? "?" + closeQ : ""}` };
  const sheet = H.pitches.find((p) => p.id === one("pitch")) || null;
  const today = teamToday(a.team.timezone || "America/New_York");
  const idOf = (name: string) => pitches.find((p) => p.name === name)?.id || undefined;
  // A4 (Drew's seventh set): each arsenal pitch's card against its measured uploads, in v1.1 kinds (as the database checks
  // a card), and his arm slot against any measured release height
  // A4f (eighth set, ruling 3): with the record's own shape tag, after the same v1.1 migration the iPad applies before the
  // engine (read only: the dashboard never writes the record)
  const arsenal = pitches.filter((p) => p.id && p.name).map((p) => { const v = v11Pitch({ kind: String(p.kind || ""), shape: String((p as { shape?: string }).shape || ""), type: p.type ?? undefined });
    return { id: String(p.id), name: String(p.name), kind: v.kind, shape: v.shape }; });
  const rec = new Map(arsenal.map((p) => [p.id, recordTag(p)] as const));
  // ruling 5: measured wins as soon as any upload of the pitch exists, developing ones included (A4c review 2)
  const upsOf = (id: string) => // above zero as soon as any upload of it exists (upload days plus developing pitches; only "any" is used)
    { const h = H.pitches.find((x) => x.id === id); return h ? h.uploads + h.developing : 0; };
  const devOnly = (id: string) => { const h = H.pitches.find((x) => x.id === id); return !!h && h.uploads === 0 && h.developing > 0; };
  const shapes = new Map(arsenal.map((p) => [p.id, pitchShape(p, P.shapes, upsOf(p.id))] as const));
  const dev = new Set(arsenal.filter((p) => devOnly(p.id)).map((p) => p.id));   // A4f: measured only by developing uploads
  // A4d: what a fit note may count (ruling 8): a shape only from a card for the pitch's current kind (his words); a kind
  // from that card or from logged pitches: charted in a game (PitchIQ or TrackMan game rows, any window) or in an upload
  // (a row's key is the pitch id when the event carries one; older events and TrackMan rows key by name, so match both)
  const game = d.piq.concat(d.tm), thrownIds = new Set(game.map((r) => r.key)), thrownNames = new Set(game.map((r) => r.pitch));
  // A4f (ruling 3): a note reads the record's tag when it has one (notes follow the record), else his card
  const fitPitches: FitPitch[] = arsenal.map((p) => { const s = shapes.get(p.id), h = H.pitches.find((x) => x.id === p.id);
    const said = s && (s.state === "said" || s.state === "both") ? s.card.id : null;
    return { kind: p.kind, card: fitShape(rec.get(p.id) ?? null, said), said: said !== null, logged: thrownIds.has(p.id) || thrownNames.has(p.name) || (!!h && h.uploads + h.developing > 0) }; });
  const slot = slotView(P.slot, ups);
  const wctx: WordsCtx = { team: t, pitcher: pid, edit: a.edit, w, src, asPlayer: a.asPlayer, hand: a.pitcher.hand || "R" };
  const sheetPitch = sheet ? arsenal.find((p) => p.id === sheet.id) || null : null;

  return (
    <div className="pd">
      <div className="pd-main">
      <div className="pd-bar glass">
        <nav className="sub-tabs" aria-label="Window">{WIN.map((x) => <Link key={x.k} href={href("w", x.k)} aria-current={w === x.k ? "page" : undefined}>{x.label}</Link>)}</nav>
        <nav className="sub-tabs small" aria-label="Source">
          <Link href={href("src", "all")} aria-current={src === "all" ? "page" : undefined}>All ({counts.all})</Link>
          <Link href={href("src", "pitchiq")} aria-current={src === "pitchiq" ? "page" : undefined}>PitchIQ-called ({counts.pitchiq})</Link>
          <Link href={href("src", "trackman")} aria-current={src === "trackman" ? "page" : undefined}>TrackMan ({counts.trackman})</Link>
        </nav>
      </div>
      <ul className="pd-legend" aria-label="How to read it">
        <li><svg width="34" height="10" aria-hidden="true"><rect x="0" y="2" width="34" height="6" rx="3" className="solid" /></svg>Solid: measured from his pitches</li>
        {lvl ? <li><svg width="34" height="10" aria-hidden="true"><line x1="1" y1="5" x2="33" y2="5" className="lvl" /></svg>Dashed line: {lvl.label} level average, public level data</li> : null}
        <li><svg width="34" height="12" aria-hidden="true"><rect x="1" y="1" width="32" height="10" rx="3" className="few" /></svg>Dashed box: not enough yet (under 10)</li>
        {[...shapes.values()].some((s) => s.state === "said") ? <li><span className="pw-chip pw-key" aria-hidden="true">said</span>Outlined chip: said in words, not measured</li> : null}
      </ul>

      <div className="pd-grid">
        <Hero N={N} title={title} outs={outs} lvl={lvl} dh={lastO && lastO.ofDay > 1 ? lastO : null} />
        <div className="pd-stack">
          <Pressure N={N} />
          <PutAway N={N} />
        </div>
        <Arsenal mw={moveWindow(dots.map((x) => ({ ...x, type: pitches.find((p) => p.type === x.type)?.name || x.type })), win)} w={w} cards={cards} grade={grade} open={(name) => { const id = idOf(name); return id ? ctx.hrefPitch(id) : null; }} idOf={idOf}
          words={<ArsenalWords pitches={arsenal} shapes={shapes} asPlayer={a.asPlayer} dev={dev} />} />
        <Counts N={N} />
        {proj.show ? <ProjectedCard s={proj} howHref={(() => { const q = keep(); q.set("how", "1"); return `${a.base}/dashboard?${q.toString()}`; })()} /> : null}
        <Versions H={H} ctx={ctx} hand={a.pitcher.hand || "R"} />
        <WordsCard P={P} slot={slot} pitches={arsenal} shapes={shapes} c={wctx} hrefPitch={ctx.hrefPitch} sp={{ slot_ok: one("slot_ok"), slot_error: one("slot_error") }} wide dev={dev} rec={rec} />
        {fitVisible(a.team.level, a.asPlayer, fitSee, a.team.active) ? <FitCard pitches={fitPitches} slot={slot.pick} hand={a.pitcher.hand || "R"} asPlayer={a.asPlayer} superseded={!!slot.superseded} /> : null}
      </div>
      <p className="shell-note small pd-foot">{src === "all" ? "PitchIQ-called games and TrackMan game files; a day charted in PitchIQ and also uploaded from TrackMan counts once." : src === "pitchiq" ? "Only games called in PitchIQ." : "Only TrackMan game files: they carry no play results, runners or outs, so hits and the pressure splits stay empty."} A rate needs 10 before it shows.</p>
      </div>
      {proj.show && one("how") === "1" && !sheet ? <ProjectedHow closeHref={ctx.closeHref} /> : sheet ? <PitchSheet p={sheet} ctx={ctx} hand={a.pitcher.hand || "R"} sp={{ ok: one("ok"), error: one("error"), remove: one("remove") }} today={today}
        wordsMsg={shapeMsg({ ok: one("ok"), error: one("error") }, a.asPlayer)}
        words={sheetPitch ? <ShapeSection pitch={sheetPitch} s={shapes.get(sheetPitch.id)!} c={wctx} ready={P.ready} devOnly={devOnly(sheetPitch.id)} rec={rec.get(sheetPitch.id) ?? null} fitOn={fitVisible(a.team.level, a.asPlayer, fitSee, a.team.active)} /> : null} /> : <ReturnFocus />}
    </div>
  );
}

function Few({ n, of = "pitches" }: { n: number; of?: string }) {
  const ONE: Record<string, string> = { pitches: "pitch", batters: "batter", "located pitches": "located pitch", swings: "swing", "at-bats": "at-bat", "pitches with a result": "pitch with a result" };
  return <span className="few">{n ? `${n} ${n === 1 ? ONE[of] || of : of}, not enough yet` : "None yet"}</span>;
}
function Fig({ label, r, sub, accent, mark }: { label: string; r: number | null; sub: React.ReactNode; accent?: boolean; mark?: React.ReactNode }) {
  return (
    <div className="fig-cell">
      <h3 className="lab">{label}</h3>
      {r === null ? <p className="big few-box"><span aria-hidden="true">–</span><span className="sr">{label}: not enough yet</span></p> : <p className={`big${accent ? " accent" : ""}`}>{r}%</p>}
      <p className="sub">{sub}</p>
      {mark}
    </div>
  );
}
function LevelMark({ his, level, max }: { his: number | null; level: number; max: number }) {
  const x = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  return (
    <div className="meter" aria-hidden="true">
      {his !== null ? <i style={{ width: x(his) }} /> : null}
      <b style={{ left: x(level) }} />
    </div>
  );
}

/** Drew's ruling 4: on a doubleheader day "this outing" says which game it is and how the order was decided. */
function DhNote({ o }: { o: TrendRow }) {
  const how = o.orderedBy === "logged" ? "by when his first pitch in each was logged" : o.orderedBy === "planned" ? "by the game plans’ first-pitch times"
    : "in the order the games were entered (not every game that day has a logged pitch time or a game plan time)";
  const others = Array.from({ length: o.ofDay }, (_, i) => i + 1).filter((n) => n !== o.gameNo).map((n) => `Game ${n}`).join(" and ");
  return <p className="sub dh-note">He pitched in {o.ofDay} games on {day(o.date)}, numbered {how}. This is Game {o.gameNo}; {others} {o.ofDay > 2 ? "are" : "is"} under Last 5.</p>;
}
const gameTag = (p: TrendRow) => (p.ofDay > 1 ? `Game ${p.gameNo}` : "");

function Hero({ N, title, outs, lvl, dh }: { N: Now; title: string; outs: { piq: number; tm: number }; lvl?: { K: number; BB: number; label: string }; dh: TrendRow | null }) {
  const s = N.summary, q = N.quality, z = N.zone;
  const kbb = s.kbb.noWalks ? "no BB" : s.kbb.ratio === null ? null : s.kbb.ratio.toFixed(1);
  const lk = lvl ? Math.round(lvl.K * 100) : null, lb = lvl ? Math.round(lvl.BB * 100) : null;
  return (
    <section className="pd-card w8 pd-hero" aria-labelledby="h-hero">
      <header className="card-head">
        <h2 id="h-hero">{title}</h2>
        <p>{plural(s.pitches, "pitch", "pitches")} · {plural(s.bf, "batter")}{outs.piq ? ` · PitchIQ-called ${plural(outs.piq, "outing")}` : ""}{outs.tm ? ` · TrackMan ${plural(outs.tm, "game day")}` : ""}</p>
      </header>
      {dh ? <DhNote o={dh} /> : null}
      <div className="figs">
        <div className="fig-cell">
          <h3 className="lab">K/BB</h3>
          {kbb === null ? <p className="big few-box"><span aria-hidden="true">–</span><span className="sr">K/BB: not enough yet</span></p> : <p className="big">{kbb}</p>}
          <p className="sub">{s.k} K · {s.bb} BB{kbb === null ? <><br /><Few n={s.bf} of="batters" /></> : null}</p>
        </div>
        <Fig label="K %" r={pct(s.kPct)} sub={s.kPct.pct === null ? <Few n={s.bf} of="batters" /> : <>of {plural(s.bf, "batter")}{lk !== null ? <><br />level {lk}%</> : null}</>}
          mark={lk !== null ? <LevelMark his={s.kPct.pct} level={lk} max={50} /> : null} />
        <Fig label="BB %" r={pct(s.bbPct)} sub={s.bbPct.pct === null ? <Few n={s.bf} of="batters" /> : <>of {plural(s.bf, "batter")}{lb !== null ? <><br />level {lb}%</> : null}</>}
          mark={lb !== null ? <LevelMark his={s.bbPct.pct} level={lb} max={30} /> : null} />
        <Fig label="Strike %" r={pct(s.strikePct)} sub={s.strikePct.pct === null ? <Few n={s.pitches} /> : <>{s.strikes} of {s.pitches}{s.strikesPerBall !== null ? <><br />{s.strikesPerBall.toFixed(2)} strikes per ball</> : null}</>} />
        <Fig label="Quality strike %" r={pct(q.rate)} accent sub={q.rate.pct === null ? <Few n={q.rate.n} /> : <>{q.quality} of {q.rate.n}{q.unknown ? <><br />{q.unknown} in play, result not logged</> : null}</>} />
        <Fig label="Zone %" r={pct(z.rate)} sub={z.rate.pct === null ? <Few n={z.located} of="located pitches" /> : <>{z.inZone} of {z.located} located<br />({z.coveragePct === null ? "" : `${Math.round(z.coveragePct)}% of pitches`})</>} />
      </div>
      <p className="sub q-def">Quality strike %: {QUALITY_WORDS.short}.</p>
      <Went q={q} />
      <Trend N={N} W={840} cls="wide" />
      <Trend N={N} W={360} cls="narrow" />
    </section>
  );
}

function Went({ q }: { q: Now["quality"] }) {
  if (q.n < 10) return <div className="went-few"><h3 className="lab">Where his pitches went</h3><Few n={q.n} /></div>;
  const parts = [{ k: "q", n: q.quality, label: "Quality strike" }, { k: "o", n: q.otherStrikes, label: "Other strike" }, { k: "b", n: q.balls, label: "Ball" }, { k: "u", n: q.unknown, label: "In play, result not logged" }].filter((p) => p.n);
  const share = (n: number) => Math.round((n / q.n) * 100);   // only to decide whether a segment has room for its label
  return (
    <div className="went">
      <h3 className="lab">Where his {q.n} pitches went</h3>
      <div className="went-bar" role="img" aria-label={`Of ${q.n} pitches: ${parts.map((p) => `${p.n} ${p.label.toLowerCase()}`).join("; ")}`}>
        {parts.map((p) => <span key={p.k} className={`p-${p.k}`} style={{ flexGrow: p.n }}>{share(p.n) >= 8 + 2.5 * String(p.n).length ? <b>{p.n}</b> : null}</span>)}
      </div>
      <p className="sub"><i className="swatch p-q" aria-hidden="true" />Quality strike {q.quality}: {QUALITY_WORDS.quality} · <i className="swatch p-o" aria-hidden="true" />Other strike {q.otherStrikes}: {QUALITY_WORDS.other} · <i className="swatch p-b" aria-hidden="true" />Ball {q.balls}: {QUALITY_WORDS.ball}{q.unknown ? <> · <i className="swatch p-u" aria-hidden="true" />In play, result not logged {q.unknown}: TrackMan files</> : null}</p>
    </div>
  );
}

function Trend({ N, W, cls }: { N: Now; W: number; cls: string }) {
  const pts = N.trend;
  if (!pts.length) return null;
  if (pts.every((p) => p.quality.pct === null)) return cls === "wide" ? <div className="went-few"><h3 className="lab">Quality strike % by outing</h3><span className="few">{plural(pts.length, "outing")}, none with 10 pitches yet</span></div> : null;
  const dhs = pts.some((p) => p.ofDay > 1), H = (W < 500 ? 200 : 170) + (dhs ? 14 : 0), L = 52, R = 24, T = 30, B = dhs ? 44 : 30;
  const vals = pts.map((p) => p.quality.pct).filter((v): v is number => v !== null);
  const lo = vals.length ? Math.max(0, Math.floor((Math.min(...vals) - 5) / 10) * 10) : 30, hi = vals.length ? Math.min(100, Math.ceil((Math.max(...vals) + 5) / 10) * 10) : 70;
  const X = (i: number) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1)), Y = (v: number) => T + ((hi - v) * (H - T - B)) / (hi - lo || 1);
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const line = pts.map((p, i) => (p.quality.pct === null ? null : `${X(i)},${Y(p.quality.pct)}`));
  const segs: string[][] = [[]];
  for (const pt of line) { if (pt) segs[segs.length - 1].push(pt); else if (segs[segs.length - 1].length) segs.push([]); }
  const last = [...pts].reverse().find((p) => p.quality.pct !== null);
  const desc = pts.map((p) => `${day(p.date)}${p.ofDay > 1 ? `, ${gameTag(p)}` : ""}: ${p.quality.pct === null ? `${p.quality.n} pitches, not enough yet` : `${Math.round(p.quality.pct)} percent of ${p.quality.n}`}`).join("; ");
  return (
    <figure className={`trend ${cls}`}>
      <figcaption className="lab">Quality strike % by outing</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Quality strike percent by outing. ${desc}`}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="grid" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" className="tick">{v}%</text></g>)}
        {segs.filter((s) => s.length > 1).map((s, i) => <polyline key={i} points={s.join(" ")} className="tline" />)}
        {pts.map((p, i) => p.quality.pct === null
          ? <rect key={p.key} x={X(i) - 6} y={H - B - 12} width={12} height={12} rx={3} className="few" />
          : <circle key={p.key} cx={X(i)} cy={Y(p.quality.pct)} r={5} className={p === last ? "tpt last" : "tpt"} />)}
        {last ? <text x={X(pts.indexOf(last))} y={Y(last.quality.pct as number) - 14} textAnchor={pts.length > 1 && pts.indexOf(last) === pts.length - 1 ? "end" : "middle"} className="tval">{Math.round(last.quality.pct as number)}%</text> : null}
        {pts.map((p, i) => { const most = W < 500 ? 5 : 12; return (pts.length <= most || i % Math.ceil(pts.length / most) === 0 || i === pts.length - 1 || p.ofDay > 1)
          ? <text key={p.key} x={X(i)} y={H - (dhs ? 22 : 8)} textAnchor={pts.length > 1 && i === 0 ? "start" : pts.length > 1 && i === pts.length - 1 ? "end" : "middle"} className="tick">{day(p.date)}{p.ofDay > 1 ? <tspan x={X(i)} dy={15}>{gameTag(p)}</tspan> : null}</text> : null; })}
      </svg>
    </figure>
  );
}

function Rated({ r, label, sub }: { r: Rate; label: string; sub: React.ReactNode }) {
  return (
    <div className="rated">
      {r.pct === null ? <p className="mid few-box"><span aria-hidden="true">–</span><span className="sr">{label}: not enough yet</span></p> : <p className="mid">{Math.round(r.pct)}%</p>}
      <div><h3>{label}</h3><p className="sub">{r.pct === null ? <Few n={r.n} of="batters" /> : sub}</p></div>
    </div>
  );
}
function Pressure({ N }: { N: Now }) {
  const f = N.flow, p = N.pressure;
  const bars = [{ k: "Normal", s: p.normal }, { k: "Runners on", s: p.runnersOn }, { k: "Scoring position", s: p.risp }, { k: "Two outs", s: p.twoOuts }];
  const normal = p.normal.quality.pct;
  const isBelow = (v: number | null, k: string) => v !== null && normal !== null && k !== "Normal" && Math.round(v * 10) - Math.round(normal * 10) <= -50;
  const anyBelow = bars.some((b) => isBelow(b.s.quality.pct, b.k));
  return (
    <section className="pd-card w4" aria-labelledby="h-press">
      <h2 id="h-press">Ahead and under pressure</h2>
      <div className="rateds">
        <Rated r={f.firstStrike} label="First-pitch strike" sub={`${f.firstStrike.k} of ${plural(f.firstStrike.n, "batter")}`} />
        <Rated r={f.aheadAfterTwo} label="Ahead after two pitches" sub={`${f.aheadAfterTwo.k} of ${f.aheadAfterTwo.n} that saw a third pitch`} />
      </div>
      <h3 className="lab">Quality strike %, by situation</h3>
      {p.known ? (
        <ul className="bars" aria-label="Quality strike percent by situation">
          {bars.map((b) => {
            const v = b.s.quality.pct, below = isBelow(v, b.k);
            return (
              <li key={b.k}>
                <span className="bk">{b.k}</span>
                {v === null ? <span className="track few-track"><Few n={b.s.quality.n} /></span>
                  : <span className="track"><i className={b.k === "Normal" ? "norm" : below ? "low" : ""} style={{ width: `${v}%` }} /></span>}
                <span className="bv">{v === null ? "–" : `${Math.round(v)}%`}{below ? <span className="sr"> (5 points or more under his normal)</span> : null}</span>
              </li>
            );
          })}
        </ul>
      ) : <p className="sub">No pitches with the runners and outs logged{p.total ? " (TrackMan files carry none)" : ""}.</p>}
      {anyBelow ? <p className="sub"><i className="swatch low" aria-hidden="true" />Orange: 5 points or more under his normal.</p> : null}
      {p.known && p.known < p.total ? <p className="sub">{p.known} of {p.total} pitches have the runners and outs logged.</p> : null}
    </section>
  );
}

function PutAway({ N }: { N: Now }) {
  const p = N.putAway, top = Math.max(1, ...p.byPitch.map((x) => x.k));
  return (
    <section className="pd-card w4" aria-labelledby="h-put">
      <h2 id="h-put">Put-away pitch</h2>
      <p className="sub">{p.k ? `What ended his ${plural(p.k, "strikeout")}` : "No strikeouts in this window yet"}</p>
      {p.k ? (
        <ul className="bars put" aria-label="Strikeouts by pitch">
          {p.byPitch.map((x) => (
            <li key={x.key}>
              <span className="bk"><i className={`chip ${kindCls(x.kind)}`} aria-hidden="true">{x.kind}</i>{x.pitch}</span>
              <span className="track"><i style={{ width: `${(x.k / top) * 100}%`, background: kindVar(x.kind) }} /></span>
              <span className="bv">{x.k}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="sub">{p.twoStrikeAtBats ? <>Two-strike at-bats ending in a strikeout: {p.kRate.pct === null ? <Few n={p.twoStrikeAtBats} of="at-bats" /> : `${Math.round(p.kRate.pct)}% of ${p.twoStrikeAtBats}`}</> : "No two-strike at-bats yet."}
        {p.k ? <><br />Against left-handed hitters {p.bySide.L}, right-handed {p.bySide.R}{p.bySide.unknown ? `, side not logged ${p.bySide.unknown}` : ""} · in the zone {p.where.zone}, outside {p.where.outside}{p.where.unknown ? `, not located ${p.where.unknown}` : ""}</> : null}</p>
    </section>
  );
}

const SESSION: Record<string, string> = { game: "game", live_bp: "live BP", bullpen: "bullpen" };
/** What the map is showing, in words (A2a: the map follows the window over his upload days). */
function mapWords(mw: MoveWindow, w: Window["kind"]) {
  const n = mw.dots.length, ks = Object.keys(mw.sessions).sort().map((k) => SESSION[k] || k), kinds = ks.length > 1 ? `${ks.slice(0, -1).join(", ")} and ${ks[ks.length - 1]}` : ks.join("");
  if (!mw.allDays) return "Break shows once a TrackMan or Rapsodo file is uploaded";
  if (!n) return `Break in inches: no upload day in this season yet (${plural(mw.allDays, "upload day")} before it).`;
  const span = mw.days.length === 1 ? day(mw.days[0]) : `${day(mw.days[0])} to ${day(mw.days[mw.days.length - 1])}`;
  const which = w === "outing" ? "his latest upload day" : w === "last5" ? (mw.days.length === 1 ? "his only upload day" : `his latest ${plural(mw.days.length, "upload day")}`) : mw.days.length === mw.allDays ? `all ${plural(mw.days.length, "upload day")}` : `${plural(mw.days.length, "upload day")} this season`;
  return `Break in inches: ${which}, ${span} (${kinds}), ${plural(n, "pitch", "pitches")}. Uploads only; the source buttons change the cards, not the map.`;
}
function Arsenal({ mw, w, cards, grade, open, idOf, words }: { mw: MoveWindow; w: Window["kind"]; cards: ReturnType<typeof scorecard>; grade: (name: string) => unknown; open: (name: string) => string | null; idOf: (name: string) => string | undefined; words?: React.ReactNode }) {
  const dots = mw.dots;
  const M = 25, geo = (S: number) => { const H = 300; return { H, cx: S / 2, cy: H / 2, kx: (S / 2 - 30) / M, ky: (H / 2 - 22) / M }; };
  const order = cards.map((c) => c.pitch);
  const types = [...new Set(dots.map((d) => d.type))].sort((a, b) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)) || a.localeCompare(b));
  const avg = (t: string, f: "ivb" | "hb") => { const ms = dots.filter((d) => d.type === t); return Math.round(ms.reduce((a, m) => a + m[f], 0) / ms.length); };
  const kindOf = (t: string) => dots.find((d) => d.type === t)?.kind || "FB";
  return (
    <section className="pd-card w7" aria-labelledby="h-ars">
      <header className="card-head"><h2 id="h-ars">Arsenal</h2><p>{mapWords(mw, w)}</p></header>
      {dots.length ? [600, 340].map((S) => (
        <figure key={S} className={`move ${S < 500 ? "narrow" : "wide"}`}>
          {(() => { const { H, cx, cy, kx, ky } = geo(S); return (<>
          <svg viewBox={`0 0 ${S} ${H}`} width="100%" role="img" aria-label={`Movement map, inches: ${types.map((t) => `${t} ${avg(t, "ivb")} up, ${avg(t, "hb")} arm side`).join("; ")}`}>
            {[-20, -10, 10, 20].map((v) => <g key={v}><line x1={cx + v * kx} x2={cx + v * kx} y1={12} y2={H - 12} className="grid" /><text x={cx + v * kx} y={cy + 16} textAnchor="middle" className="tick">{v > 0 ? `+${v}` : `−${-v}`}</text></g>)}
            {[-20, 20].map((v) => <line key={v} x1={14} x2={S - 14} y1={cy - v * ky} y2={cy - v * ky} className="grid" />)}
            <line x1={14} x2={S - 14} y1={cy} y2={cy} className="axis" /><line x1={cx} x2={cx} y1={12} y2={H - 12} className="axis" />
            {dots.slice(0, 3000).map((m, i) => { const x = cx + Math.max(-M, Math.min(M, m.hb)) * kx, y = cy - Math.max(-M, Math.min(M, m.ivb)) * ky, c = kindVar(m.kind);
              return m.developing ? <circle key={i} cx={x} cy={y} r={4} fill="none" stroke={c} strokeWidth={1.4} /> : <circle key={i} cx={x} cy={y} r={4} fill={c} fillOpacity={0.8} />; })}
            <text x={18} y={cy - 8} className="tick">← glove side</text><text x={S - 18} y={cy - 8} textAnchor="end" className="tick">arm side →</text>
            <text x={cx + 6} y={26} className="tick">↑ rise</text><text x={cx + 6} y={H - 16} className="tick">↓ drop</text>
          </svg>
          <figcaption className="legend">{types.map((t) => <span key={t}><i className={`chip ${kindCls(kindOf(t))}`} aria-hidden="true">{kindOf(t)}</i>{t}</span>)}{dots.some((d) => d.developing) ? <span className="lab">hollow: developing</span> : null}</figcaption>
          </>); })()}
        </figure>
      )) : null}
      {words /* A4: pitches he only described: chips, never dots on the map (Drew's seventh set, ruling 1) */}
      {cards.length ? (
        <ul className="cards" aria-label="By pitch">
          {cards.map((c) => {
            const g = grade(c.pitch), few = c.n < 10, href = open(c.pitch);
            const body = (<>
                <h3><i className={`chip ${kindCls(c.kind)}`} aria-hidden="true">{c.kind}</i>{c.pitch}</h3>
                {few ? <p className="sub"><Few n={c.n} /></p> : (<>
                  <p className="sub">{c.usage.pct === null ? "" : `${Math.round(c.usage.pct)}% of pitches`}</p>
                  <p className="mid">{Math.round(c.strike.pct as number)}%<span> strikes</span></p>
                  <p className="sub">{c.whiff.pct === null ? <>Whiff: <Few n={c.swings} of="swings" /></> : `Whiff ${Math.round(c.whiff.pct)}% of ${c.swings} swings`}</p>
                </>)}
                <p className="sub">{typeof g === "number" ? `Grade ${g}` : "No grade set"}{c.velo ? ` · about ${Math.round(c.velo.avg)} mph (${plural(c.velo.n, "reading")})` : ""}</p>
            </>);
            // A2: a card opens the pitch's history sheet (versions, shape over time, before and after)
            return (
              <li key={c.key} className={`${few ? "few-card" : ""}${href ? " has-link" : ""}`} style={{ ["--c" as string]: kindVar(c.kind) }}>
                {href ? <Link href={href} scroll={false} className="card-link" id={`card-${idOf(c.pitch)}`}>{body}<span className="pv-sr">Open its history</span><svg className="card-arrow" width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></Link> : body}
              </li>
            );
          })}
        </ul>
      ) : <p className="sub"><Few n={0} /></p>}
      {cards.length ? <p className="sub">Open a pitch for its versions, its shape over time and before and after.</p> : null}
    </section>
  );
}

function Counts({ N }: { N: Now }) {
  const c = N.byCount, o = c.overall.pct === null ? null : Math.round(c.overall.pct);
  const cell = (k: string) => c.cells.find((x) => x.count === k)!;
  const low = c.lowest ? cell(c.lowest) : null, unknownHere = c.cells.some((x) => x.n !== x.quality.n);
  return (
    <section className="pd-card w5" aria-labelledby="h-cnt">
      <header className="card-head"><h2 id="h-cnt">Where he loses at-bats</h2><p>Quality strike % by count</p></header>
      <table className="cgrid">
        <caption className="sr">Quality strike percent by count, balls across, strikes down</caption>
        <thead><tr><td /><th scope="col">0 balls</th><th scope="col">1 ball</th><th scope="col">2 balls</th><th scope="col">3 balls</th></tr></thead>
        <tbody>
          {[0, 1, 2].map((s) => (
            <tr key={s}><th scope="row">{s} {s === 1 ? "strike" : "strikes"}</th>
              {[0, 1, 2, 3].map((b) => { const x = cell(`${b}-${s}`); return (
                <td key={b} className={x.band ? `b-${x.band}${x.count === c.lowest ? " lowest" : ""}` : "few-box"}>
                  <span className="cc">{x.count}</span>
                  <span className="cv">{x.quality.pct === null ? <><span aria-hidden="true">–</span><span className="sr">not enough yet,</span></> : `${Math.round(x.quality.pct)}%`}</span>
                  <span className="cn">{x.quality.n}<span className="cu"> {x.quality.n === 1 ? "pitch" : "pitches"}</span></span>
                </td>); })}
            </tr>
          ))}
        </tbody>
      </table>
      {o !== null ? (
        <ul className="clegend" aria-label="Colours">
          <li><i className="b-above" />Above his {o}% (5 points or more)</li><li><i className="b-near" />Near it</li><li><i className="b-below" />Below it</li>
        </ul>
      ) : null}
      <p className="sub">{low && o !== null ? <>Lowest is <strong>{low.count} at {Math.round(low.quality.pct as number)}%</strong>, against {o}% overall. </> : null}A dash means under 10 pitches in that count{unknownHere ? " (a ball in play with no result logged isn't counted)" : ""}.</p>
    </section>
  );
}
