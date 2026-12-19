import "server-only";
import Link from "next/link";
import type { Cmp, History, Mark, Measure, PitchHistory, RateR, ShapePoint, SideCmp, Suggestion } from "@/lib/dash_history";
import { dismissSuggestion, markVersion, unmarkVersion } from "./history_actions";
import { Sheet } from "./Sheet";

// History (analytics A2): the "Pitch versions" widget on the dashboard and a pitch's detail sheet. The shape change is
// measured (solid); results are "early sign" at most, never a verdict (Drew's ruling 6), and only when both versions
// have 10; ranges are 80% ranges. Results come from game files and PitchIQ-called games only; bullpens and live BP
// feed the shape only. Horizontal numbers are arm side positive for both hands (the importer mirrors a lefty's).
const KINDS6 = ["FB", "SI", "FC", "SL", "CB", "CH"];
const kindCls = (k: string) => `k-${KINDS6.includes(k) ? k : "FB"}`;
const day = (d: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
const dayBefore = (d: string) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const num = (v: number, dp: number) => new Intl.NumberFormat("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(Math.abs(v));
const minus = (v: number) => (v < 0 ? "−" : "");

export const MEASURE_LABEL: Record<Measure, string> = { hb: "Side break", ivb: "Rise or drop", spin: "Spin", velo: "Speed", relH: "Release height", relS: "Release side" };
const ORDER: Measure[] = ["hb", "ivb", "spin", "velo", "relH", "relS"];
const DP: Record<Measure, number> = { hb: 1, ivb: 1, spin: 0, velo: 1, relH: 2, relS: 2 };
/** a measure's value in words: "8.4 in arm side", "3.1 in drop", "2,410 rpm" */
export function val(m: Measure, v: number) {
  if (m === "hb") return `${num(v, 1)} in ${v >= 0 ? "arm side" : "glove side"}`;
  if (m === "ivb") return `${num(v, 1)} in ${v >= 0 ? "rise" : "drop"}`;
  if (m === "spin") return `${minus(v)}${num(v, 0)} rpm`;
  if (m === "velo") return `${minus(v)}${num(v, 1)} mph`;
  return `${minus(v)}${num(v, 2)} ft`;
}
/** a change in words: "6.1 in toward the arm side", "150 rpm less" */
export function change(m: Measure, c: number) {
  if (c === 0) return "the same";
  if (m === "hb") return `${num(c, 1)} in toward the ${c > 0 ? "arm" : "glove"} side`;
  if (m === "ivb") return `${num(c, 1)} in ${c > 0 ? "more rise" : "more drop"}`;
  if (m === "spin") return `${num(c, 0)} rpm ${c > 0 ? "more" : "less"}`;
  if (m === "velo") return `${num(c, 1)} mph ${c > 0 ? "faster" : "slower"}`;
  if (m === "relH") return `${num(c, 2)} ft ${c > 0 ? "higher" : "lower"}`;
  return `${num(c, 2)} ft toward the ${c > 0 ? "arm" : "glove"} side`;
}
const SIDE = { R: "right-handed hitters", L: "left-handed hitters" };
const METRIC: Record<"strike" | "whiff" | "quality", { label: string; of: (r: RateR) => string }> = {
  whiff: { label: "Whiff %", of: (r) => `${plural(r.n, "swing")}` },
  strike: { label: "Strike %", of: (r) => `${plural(r.n, "pitch", "pitches")}` },
  quality: { label: "Quality strike %", of: (r) => `${plural(r.n, "pitch", "pitches")}` },
};
const pc = (r: RateR) => (r.pct === null ? null : `${Math.round(r.pct)}%`);
// a difference in points reads the shown after minus the shown before, so it always agrees with the two numbers beside it
const shownDiff = (m: Cmp) => (m.diff === null || m.before.pct === null || m.after.pct === null ? null : Math.round(m.after.pct) - Math.round(m.before.pct));
const tagCls = (c: Cmp) => (c.label === "early sign" ? "on" : c.label === "not comparable" ? "nc" : "off");
const tagOf = (c: Cmp) => (c.label === "early sign" ? `Early sign · ranges ${c.overlap ? "overlap" : "don’t overlap"}` : c.label === "not comparable" ? "Not comparable" : "Not enough yet");
const who = (m: Mark) => `${m.source === "suggested" ? "confirmed from a suggestion" : "marked"} by ${m.marked_as === "player" ? "the pitcher" : "a coach"}`;
const verSpan = (v: PitchHistory["versions"][number]) => (v.from && v.to ? `${day(v.from)} to ${day(dayBefore(v.to))}` : v.from ? `from ${day(v.from)}` : v.to ? `up to ${day(dayBefore(v.to))}` : "all so far");

export type Ctx = { base: string; team: string; pitcher: string; edit: boolean; ready: boolean; w: string; src: string; hrefPitch: (id: string) => string; closeHref: string };

// ---------------------------------------------------------------- the range chart (the design's "Slider versions" chart)
function Ranges({ c, metric, a, b }: { c: Cmp; metric: keyof typeof METRIC; a: number; b: number }) {
  const A = c.before, B = c.after;
  if (A.pct === null || B.pct === null) return null;
  const top = Math.max(20, Math.ceil(Math.max(A.hi as number, B.hi as number) / 20) * 20), W = 320, x = (v: number) => 18 + (v / top) * (W - 36);
  const ticks = Array.from({ length: top / 20 + 1 }, (_, i) => i * 20);
  const lo = Math.max(A.lo as number, B.lo as number), hi = Math.min(A.hi as number, B.hi as number);
  const words = `v${a} ${pc(A)}, range ${Math.round(A.lo as number)} to ${Math.round(A.hi as number)}, ${METRIC[metric].of(A)}. v${b} ${pc(B)}, range ${Math.round(B.lo as number)} to ${Math.round(B.hi as number)}, ${METRIC[metric].of(B)}. ${c.overlap ? "The ranges overlap." : "The ranges don’t overlap."}`;
  return (
    <svg viewBox={`0 0 ${W} 132`} width="100%" role="img" aria-label={`${METRIC[metric].label}: ${words}`} className="pv-ranges">
      {ticks.map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={10} y2={96} className="grid" /><text x={x(t)} y={124} textAnchor="middle" className="tick">{t}%</text></g>)}
      {c.overlap ? <><rect x={x(lo)} y={12} width={Math.max(2, x(hi) - x(lo))} height={84} rx={6} className="pv-overlap" /><text x={Math.min(Math.max((x(lo) + x(hi)) / 2, 70), W - 70)} y={110} textAnchor="middle" className="tick">ranges overlap here</text></> : null}
      {[[A, 36, a], [B, 80, b]].map(([r, y, n]) => { const R = r as RateR, Y = y as number; return (
        <g key={Y}>
          <line x1={x(R.lo as number)} x2={x(R.hi as number)} y1={Y} y2={Y} className="pv-range" />
          <circle cx={x(R.pct as number)} cy={Y} r={7} className="pv-dot" />
          <text x={Math.max(4, Math.min(x(R.lo as number), W - 170))} y={Y - 12} className="pv-lab">{`v${n} · ${pc(R)} · ${METRIC[metric].of(R)}`}</text>
        </g>); })}
    </svg>
  );
}

// ---------------------------------------------------------------- the widget
// the manual mark is the main path: a marked version always shows; a suggestion after it is mentioned under it
type Latest = { p: PitchHistory; date: string; kind: "version"; later: Suggestion | null } | { p: PitchHistory; date: string; kind: "suggestion"; s: Suggestion };
function latestChange(p: PitchHistory): Latest | null {
  const v = p.versions.length > 1 ? p.versions[p.versions.length - 1] : null, s = p.suggestions.length ? p.suggestions[p.suggestions.length - 1] : null;
  if (v) return { p, date: v.from as string, kind: "version", later: s && s.date > (v.from as string) ? s : null };
  return s ? { p, date: s.date, kind: "suggestion", s } : null;
}
// the widget's shape rows: the three biggest changes against the check's own jump sizes, leaving out changes too small
// to tell apart from day-to-day wobble (under a tenth of the jump size: 0.5 in, 40 rpm, 0.3 mph, 0.05 ft)
const SIZE: Record<Measure, number> = { hb: 5, ivb: 5, spin: 400, velo: 3, relH: 0.5, relS: 0.5 };
const biggest = (rows: { m: Measure; before: number; after: number; change: number }[]) =>
  rows.filter((r) => Math.abs(r.change) >= SIZE[r.m] / 10).sort((x, y) => Math.abs(y.change) / SIZE[y.m] - Math.abs(x.change) / SIZE[x.m]).slice(0, 3);
function pick(side: SideCmp) {
  const order = ["whiff", "strike", "quality"] as const;
  return order.find((k) => side[k].label === "early sign") || order.find((k) => side[k].label === "not comparable") || "whiff";
}

export function Versions({ H, ctx, hand }: { H: History; ctx: Ctx; hand: string }) {
  const changes = H.pitches.map(latestChange).filter((x): x is Latest => !!x).sort((a, b) => (a.date < b.date ? 1 : -1));
  const open = (
    <nav className="pv-open" aria-label="Each pitch’s history">
      <p className="lab">Each pitch’s history</p>
      <ul>{H.pitches.map((p) => <li key={p.id}><Link href={ctx.hrefPitch(p.id)} scroll={false} id={`ver-${p.id}`}><i className={`chip ${kindCls(p.kind)}`} aria-hidden="true">{p.kind}</i>{p.name}<Arrow /></Link></li>)}</ul>
    </nav>
  );
  if (!H.uploadDays && !H.marks) {
    return (
      <section className="pd-card w12 pv-card pv-empty" aria-labelledby="h-ver">
        <header className="card-head"><h2 id="h-ver">Pitch versions</h2><p>0 upload days · 0 marks</p></header>
        <p className="pv-lead">No pitch versions yet: there are no uploads and no marks for him.</p>
        <ul className="pv-would">
          <li><strong>An upload</strong> (a TrackMan or Rapsodo file: bullpen, live BP or game) adds each pitch’s shape by day, and the upload check suggests a change when a shape jumps.</li>
          <li><strong>A mark</strong> starts a new version of a pitch from a date you pick, such as the day a new grip started. Then each version’s results show side by side.</li>
        </ul>
        {ctx.edit ? <p className="sub"><Link href={`${ctx.base}/uploads`} className="pv-link pv-tap">Upload a file</Link> or open a pitch below to mark a change.</p> : null}
        {H.pitches.length ? open : null}
      </section>
    );
  }
  return (
    <section className="pd-card w12 pv-card" aria-labelledby="h-ver">
      <header className="card-head"><h2 id="h-ver">Pitch versions</h2><p>{plural(H.uploadDays, "upload day")} · {plural(H.marks, "mark")}</p></header>
      {changes.length ? (
        <ul className="pv-list">
          {changes.map((c) => <li key={c.p.id}>{c.kind === "version" ? <VersionChange p={c.p} later={c.later} /> : <SuggestedChange p={c.p} s={c.s} />}</li>)}
        </ul>
      ) : <p className="pv-lead">Nothing marked or suggested yet. Open a pitch for its shape by day, or to mark the day a change started.</p>}
      {open}
      {H.unmatched.length ? <p className="sub">Also uploaded, not in his arsenal so without versions: {H.unmatched.map((u) => `${u.type} (${plural(u.n, "pitch", "pitches")})`).join(", ")}.</p> : null}
      <p className="sub pv-foot">The shape change is measured from his uploads. Results are an early sign at most: 80% ranges, against hitters on the same side, in a similar count mix, from game files and PitchIQ-called games only.</p>
    </section>
  );
}
function Arrow() { return <svg className="pv-arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>; }

function ShapeRows({ rows }: { rows: { m: Measure; before: number; after: number; change: number }[] }) {
  if (!rows.length) return <p className="sub">No upload shape on both sides of the change yet, so nothing is measured.</p>;
  return (
    <table className="pv-shape">
      <thead><tr><th scope="col">Shape</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Change (measured)</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.m}><th scope="row">{MEASURE_LABEL[r.m]}</th><td>{val(r.m, r.before)}</td><td>{val(r.m, r.after)}</td><td>{change(r.m, r.change)}</td></tr>)}</tbody>
    </table>
  );
}
function VersionChange({ p, later }: { p: PitchHistory; later: Suggestion | null }) {
  const B = p.versions[p.versions.length - 1], c = p.compare!;
  const rows = biggest(ORDER.map((m) => (c.shape[m] ? { m, ...c.shape[m]! } : null)).filter((x): x is NonNullable<typeof x> => !!x));
  const side = c.mainSide ? c.sides[c.mainSide] : null, k = side ? pick(side) : "whiff", cm = side ? side[k] : null;
  return (
    <article className="pv-item" aria-labelledby={`pv-${p.id}`}>
      <header className="pv-head">
        <h3 id={`pv-${p.id}`}><i className={`chip ${kindCls(p.kind)}`} aria-hidden="true">{p.kind}</i>{p.name}: v{c.after} from {day(B.from as string)}</h3>
      </header>
      <p className="sub">{B.mark ? `${who(B.mark)[0].toUpperCase()}${who(B.mark).slice(1)}` : ""}{B.mark?.note ? `: “${B.mark.note}”` : ""}. v{c.before} was {verSpan(p.versions[p.versions.length - 2])}.</p>
      {rows.length || !c.shapeMeasured ? <ShapeRows rows={rows} /> : <p className="sub">The upload shape barely changed (under a tenth of the check’s jump size on every measure).</p>}
      {side && cm ? (
        <div className="pv-res">
          <p className="lab">{METRIC[k].label} against {SIDE[c.mainSide!]}, with its range <span className={`pv-tag ${tagCls(cm)}`}>{tagOf(cm)}</span></p>
          {cm.label === "early sign" ? <Ranges c={cm} metric={k} a={c.before} b={c.after} />
            : cm.label === "not comparable" ? <p className="sub">Not comparable: he threw it in very different counts in the two versions, so no difference is shown.</p>
            : <p className="sub few-line">Not enough yet: v{c.before} has {METRIC[k].of(cm.before)}, v{c.after} has {METRIC[k].of(cm.after)}; each needs 10.</p>}
        </div>
      ) : <p className="sub few-line">Results: no games against either side in both versions yet.</p>}
      {later ? <p className="sub">The upload check also suggests a later change, on {day(later.date)}. Open the pitch to see it.</p> : null}
    </article>
  );
}
function SuggestedChange({ p, s }: { p: PitchHistory; s: Suggestion }) {
  return (
    <article className="pv-item" aria-labelledby={`pv-${p.id}`}>
      <header className="pv-head">
        <h3 id={`pv-${p.id}`}><i className={`chip ${kindCls(p.kind)}`} aria-hidden="true">{p.kind}</i>{p.name}: a change on {day(s.date)}?</h3>
        <span className="pv-tag off">Suggested, not marked</span>
      </header>
      <p className="sub">The upload check saw a jump on {day(s.date)}, and the next upload day ({day(s.confirmedBy)}) showed the same jump. It only suggests: nothing changes until someone marks it.</p>
      <ShapeRows rows={s.measures.map((m) => ({ m: m.measure, before: m.before, after: m.after, change: m.change }))} />
    </article>
  );
}

// ---------------------------------------------------------------- the detail sheet
const ERR: Record<string, string> = { date: "Pick a date from 2000 up to today.", note: "Keep the note to 200 characters.", dup: "That pitch already has a version starting that day.", dup_day: "That pitch already has a mark on that day.",
  pitch: "That isn’t one of his pitches.", not_allowed: "Only his coaches who review uploads and his own account can mark versions.", mark: "That didn’t work. Try again, or reload the page." };

// A4: `words` is the perceived-shape section (perceived_view.tsx ShapeSection), shown first; `wordsMsg` its status line
export function PitchSheet({ p, ctx, hand, sp, today, words, wordsMsg }: { p: PitchHistory; ctx: Ctx; hand: string; sp: Record<string, string | undefined>; today: string; words?: React.ReactNode; wordsMsg?: string | null }) {
  const remove = Number(sp.remove), hidden = (<><input type="hidden" name="team" value={ctx.team} /><input type="hidden" name="pitcher" value={ctx.pitcher} /><input type="hidden" name="pitch" value={p.id} /><input type="hidden" name="w" value={ctx.w} /><input type="hidden" name="src" value={ctx.src} /></>);
  const cuts = p.versions.slice(1).map((v) => ({ date: v.from as string, no: v.no }));
  return (
    <Sheet label={`${p.name}: history`} closeHref={ctx.closeHref} back={`card-${p.id}`} alt={`ver-${p.id}`} focus={remove ? "pv-confirm" : sp.ok || sp.error ? "pv-msg" : null}>
      <p className="sub pv-sum"><i className={`chip ${kindCls(p.kind)}`} aria-hidden="true">{p.kind}</i><span>{plural(p.uploads, "upload day")} · {plural(p.versions.length, "version")} · {plural(p.marks.length, "mark")}{p.developing ? ` · ${plural(p.developing, "developing pitch", "developing pitches")} left out of the shape` : ""}. The dashboard behind this stays as it was.</span></p>
      <div role="status" className="pv-msg" id="pv-msg" tabIndex={-1}>{wordsMsg ? wordsMsg : sp.ok === "marked" ? "Marked. The new version starts that day." : sp.ok === "removed" ? "Mark removed." : sp.ok === "dismissed" ? "Saved as not a change. The upload check won’t suggest that day again." : sp.ok === "undone" ? "Undone. The upload check can suggest that day again." : sp.error ? ERR[sp.error] || ERR.mark : ""}</div>

      {words}

      <section aria-labelledby="pv-h-ver"><h3 id="pv-h-ver">Versions</h3>
        <ol className="pv-vers">
          {p.versions.map((v) => (
            <li key={v.no}>
              <span className="pv-vno">v{v.no}</span>
              <span><strong>{verSpan(v)}</strong>{v.mark ? <> · {who(v.mark)}{v.mark.note ? <>: “{v.mark.note}”</> : null}</> : null}
                <span className="pv-vn">{plural(v.results.all.pitches, "game pitch", "game pitches")} · {plural(v.shape.n, "upload pitch", "upload pitches")}</span></span>
              {v.mark && ctx.edit ? (remove === v.mark.id ? (
                <form action={unmarkVersion} className="pv-confirm">{hidden}<input type="hidden" name="mark" value={v.mark.id} />
                  <p id="pv-confirm" tabIndex={-1}>Remove the {day(v.from as string)} mark? v{v.no - 1} and v{v.no} join back into one version.</p>
                  <button type="submit" className="pv-btn danger">Remove the mark</button> <Link href={`${ctx.hrefPitch(p.id)}`} replace scroll={false} className="pv-link pv-tap">Keep it</Link>
                </form>) : <Link href={`${ctx.hrefPitch(p.id)}&remove=${v.mark.id}`} replace scroll={false} className="pv-link small">Remove…</Link>) : null}
            </li>
          ))}
        </ol>
        {p.suggestions.filter((s) => !p.versions.some((v) => v.from === s.date)).map((s) => (
          <div key={s.date} className="pv-suggest">
            <p><strong>Suggested by the upload check: a change on {day(s.date)}.</strong> {s.measures.map((m) => `${MEASURE_LABEL[m.measure]} ${change(m.measure, m.change)} (from ${val(m.measure, m.before)}), ${m.z} times his day-to-day spread`).join("; ")}. The next upload day ({day(s.confirmedBy)}) showed the same jump. It only suggests: nothing changes until someone marks it.</p>
            {ctx.edit && ctx.ready ? (
              <div className="pv-acts">
                <form action={markVersion}>{hidden}<input type="hidden" name="starts" value={s.date} /><input type="hidden" name="source" value="suggested" /><button type="submit" className="pv-btn">Mark a new version from {day(s.date)}</button></form>
                <form action={dismissSuggestion}>{hidden}<input type="hidden" name="day" value={s.date} /><button type="submit" className="pv-btn ghost">Not a change</button></form>
              </div>) : null}
          </div>
        ))}
        {p.dismissed.length ? (
          <ul className="pv-dismissed" aria-label="Suggestions called not a change">
            {p.dismissed.map((m) => (
              <li key={m.id}>
                <span>{day(m.starts_on)}: suggested, then called not a change by {m.marked_as === "player" ? "the pitcher" : "a coach"}.</span>
                {ctx.edit && ctx.ready ? <form action={unmarkVersion}>{hidden}<input type="hidden" name="mark" value={m.id} /><input type="hidden" name="undo" value="1" /><button type="submit" className="pv-link pv-tap">Undo</button></form> : null}
              </li>
            ))}
          </ul>) : null}
      </section>

      <section aria-labelledby="pv-h-shape"><h3 id="pv-h-shape">Shape over time</h3>
        {p.points.length ? (<>
          <p className="sub">Each dot is one upload day’s average (bullpen, live BP and game files). {hand === "L" ? "He’s a lefty: side numbers are mirrored so arm side is positive, the same as for a righty." : "Arm side is positive."}{cuts.length ? " A vertical line is where a version starts." : ""}</p>
          <div className="pv-charts">{ORDER.filter((m) => p.points.some((x) => x[m])).map((m) => <ShapeChart key={m} pts={p.points} m={m} cuts={cuts} />)}</div>
          <details className="pv-days"><summary>Numbers by day</summary>
            <div className="pv-scroll"><table><thead><tr><th scope="col">Day</th><th scope="col">Pitches</th>{ORDER.map((m) => <th key={m} scope="col">{MEASURE_LABEL[m]}</th>)}</tr></thead>
              <tbody>{p.points.map((x) => <tr key={x.date}><th scope="row">{day(x.date)}</th><td>{x.n}</td>{ORDER.map((m) => <td key={m}>{x[m] ? val(m, x[m]!.avg) : "–"}</td>)}</tr>)}</tbody></table></div>
          </details>
        </>) : <p className="sub few-line">No uploads of this pitch yet. An upload (TrackMan or Rapsodo) adds his shape by day.</p>}
      </section>

      <section aria-labelledby="pv-h-ba"><h3 id="pv-h-ba">Before and after</h3>
        {p.compare ? <BeforeAfter p={p} /> : <p className="sub">Before and after shows once this pitch has two versions: mark the day a change started.</p>}
      </section>

      <section aria-labelledby="pv-h-mark"><h3 id="pv-h-mark">Mark a new version</h3>
        {!ctx.ready ? <p className="sub">Marking isn’t switched on for this team yet.</p> : ctx.edit ? (
          <form action={markVersion} className="pv-form pq-form">{hidden}
            <label htmlFor="pv-starts">Starts on</label>
            <input id="pv-starts" name="starts" type="date" required min="2000-01-01" max={today} defaultValue={today} autoComplete="off" />
            <label htmlFor="pv-note">Note <span className="pv-opt">(optional, up to 200 characters)</span></label>
            <input id="pv-note" name="note" type="text" maxLength={200} placeholder="New grip: spiked index finger…" autoComplete="off" />
            <button type="submit" className="pv-btn">Mark the new version</button>
            <p className="sub">Games and uploads from that day on count toward the new version. Who marked it is saved with it.</p>
          </form>
        ) : <p className="sub">Only his coaches who review uploads and his own account can mark versions.</p>}
      </section>
    </Sheet>
  );
}

function BeforeAfter({ p }: { p: PitchHistory }) {
  const c = p.compare!, A = p.versions[c.before - 1], B = p.versions[c.after - 1];
  const rows = ORDER.map((m) => (c.shape[m] ? { m, ...c.shape[m]! } : null)).filter((x): x is NonNullable<typeof x> => !!x);
  const sides = (["R", "L"] as const).filter((s) => c.sides[s].before + c.sides[s].after > 0).sort((x) => (x === c.mainSide ? -1 : 1));
  const cell = (r: RateR, of: (r: RateR) => string) => (r.pct === null ? <span className="few-line">{of(r)}: not enough yet</span> : <><span className="pv-nw"><strong>{pc(r)}</strong> <span className="pv-rng">{Math.round(r.lo as number)}–{Math.round(r.hi as number)}</span></span><span className="pv-vn">{of(r)}</span></>);
  return (<>
    <p className="sub">v{c.before} ({verSpan(A)}) against v{c.after} ({verSpan(B)}).</p>
    <h4>Shape: measured</h4>
    <ShapeRows rows={rows} />
    <h4>Results: an early sign at most</h4>
    {sides.length ? sides.map((s) => { const S = c.sides[s]; return (
      <div key={s} className="pv-side">
        <p className="lab">Against {SIDE[s]}: {S.before} pitches before, {S.after} after{S.comparable ? " · thrown in similar counts" : ""}</p>
        {!S.comparable && S.mix !== null ? <p className="sub">Not comparable: he threw it in very different counts in the two versions (ahead, behind, two strikes, three balls), so neither version’s rates are shown side by side.</p> : (
        <table className="pv-res-t">
          <thead><tr><th scope="col">Result</th><th scope="col">v{c.before}</th><th scope="col">v{c.after}</th><th scope="col">Difference</th></tr></thead>
          <tbody>{(["whiff", "strike", "quality"] as const).map((k) => { const m = S[k]; return (
            <tr key={k}><th scope="row">{METRIC[k].label}</th><td>{cell(m.before, METRIC[k].of)}</td><td>{cell(m.after, METRIC[k].of)}</td>
              <td>{shownDiff(m) === 0 ? <span className="pv-tag nc">No difference</span> : shownDiff(m) !== null ? <>{shownDiff(m)! > 0 ? "+" : "−"}{num(Math.abs(shownDiff(m)!), 0)} {Math.abs(shownDiff(m)!) === 1 ? "point" : "points"} <span className={`pv-tag ${tagCls(m)}`}>{tagOf(m)}</span></> : <span className={`pv-tag ${tagCls(m)}`}>{tagOf(m)}</span>}</td></tr>); })}</tbody>
        </table>)}
      </div>); }) : <p className="sub">No game pitches of this pitch in either version yet.</p>}
    <p className="sub">Ranges are 80% ranges: the true rate is likely inside them. Results come only from game files and PitchIQ-called games; a rate needs 10 in each version. Quality strike % counts a strike that wasn’t a hit or hard contact; a weak-contact hit still counts.</p>
  </>);
}

function ShapeChart({ pts, m, cuts }: { pts: ShapePoint[]; m: Measure; cuts: { date: string; no: number }[] }) {
  const xs = pts.filter((x) => x[m]), W = 320, H = 132, L = 46, R = 12, T = 14, B = 26;
  const t = (d: string) => Date.parse(d + "T00:00:00Z"), t0 = t(xs[0].date), t1 = t(xs[xs.length - 1].date);
  const vals = xs.map((x) => x[m]!.avg), floor = { hb: 1, ivb: 1, spin: 25, velo: 0.5, relH: 0.05, relS: 0.05 }[m];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.15, floor); lo -= pad; hi += pad;
  const X = (d: string) => (t1 === t0 ? (L + W - R) / 2 : L + ((t(d) - t0) / (t1 - t0)) * (W - L - R)), Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const segs: ShapePoint[][] = [];
  for (const x of xs) { const v = cuts.filter((c) => c.date <= x.date).length; (segs[v] ||= []).push(x); }
  const last = xs[xs.length - 1][m]!.avg;
  return (
    <figure className="pv-chart">
      <figcaption><span>{MEASURE_LABEL[m]}</span><span className="pv-last">{val(m, last)}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${MEASURE_LABEL[m]} by upload day: ${xs.map((x) => `${day(x.date)} ${val(m, x[m]!.avg)}`).join("; ")}`}>
        {[lo + pad, hi - pad].map((v, i) => <g key={i}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="grid" /><text x={L - 6} y={Y(v) + 4} textAnchor="end" className="tick">{minus(v)}{num(v, DP[m])}</text></g>)}
        {(m === "hb" || m === "ivb" || m === "relS") && lo < 0 && hi > 0 ? <line x1={L} x2={W - R} y1={Y(0)} y2={Y(0)} className="axis" /> : null}
        {cuts.filter((c) => c.date >= xs[0].date && c.date <= xs[xs.length - 1].date).map((c) => <g key={c.no}><line x1={X(c.date)} x2={X(c.date)} y1={T - 4} y2={H - B} className="pv-cut" /><text x={X(c.date) + 4} y={T + 6} className="tick">v{c.no}</text></g>)}
        {segs.filter(Boolean).map((s, i) => s.length > 1 ? <polyline key={i} points={s.map((x) => `${X(x.date)},${Y(x[m]!.avg)}`).join(" ")} className="pv-line" /> : null)}
        {xs.map((x) => <circle key={x.date} cx={X(x.date)} cy={Y(x[m]!.avg)} r={4} className="pv-pt" />)}
        <text x={L} y={H - 6} className="tick">{day(xs[0].date)}</text>{xs.length > 1 ? <text x={W - R} y={H - 6} textAnchor="end" className="tick">{day(xs[xs.length - 1].date)}</text> : null}
      </svg>
    </figure>
  );
}
