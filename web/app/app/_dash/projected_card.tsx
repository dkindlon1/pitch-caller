import Link from "next/link";
import type { LeverResult, Projection } from "@/lib/projected";
import { MEASURED_COVERAGE_VIEW, MIN_VIEW, type ProjectedState } from "@/lib/projected_view";
import { Sheet } from "./Sheet";

// Projected v1 (analytics A3e). It only shows what the background job cached (lib/projected_view.ts reads it with the
// signed-in person's session); nothing is computed here. Estimated, so it never looks measured: a dashed, hatched card with
// an Estimate tag, every number a range ("Range", no percentage on the card, Drew's fourth set ruling 5) with a hollow
// midpoint marker, the sample and evidence on every row, and "could", never "would". The biggest lever (runs per 7, with
// K% and BB% beside it, ruling 4) comes first, then "Also in range", then the levers still under their minimum (their
// count and "not enough yet", never a number, ruling 6). It never tells anyone how to change a grip or an arm slot.
// The K% and BB% bars share one scale, 0 to 10 points, so rows compare at a glance.
const SCALE = 10;   // points
const LEVER_TITLE: Record<LeverResult["lever"], (p: string) => string> = {
  command: (p) => `${p} command, one grade better`,
  missing_bats: (p) => `${p} missing bats, one grade better`,
  velocity: (p) => `${p}, 2 mph faster`,
};
const LEVER_WHAT: Record<LeverResult["lever"], string> = {
  command: "his strike grade on it up 1",
  missing_bats: "his confidence grade on it up 1",
  velocity: "from the high school association between speed and swings and misses",
};
const runs = (x: number) => Math.abs(x).toFixed(2);
const day = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(iso));

/** the runs-per-7 range in words: fewer runs is better (a range below zero) */
function runsWords(lo: number, hi: number) {
  const span = (x: number, y: number) => (runs(x) === runs(y) ? `about ${runs(x)}` : runs(x) === "0.00" ? `up to ${runs(y)}` : `${runs(x)} to ${runs(y)}`);
  if (hi <= 0) return `could allow ${span(hi, lo)} fewer runs per 7 innings`;
  if (lo >= 0) return `could allow ${span(lo, hi)} more runs per 7 innings`;
  return `could change runs per 7 innings by anything from ${runs(lo)} fewer to ${runs(hi)} more`;
}

/** one range on the shared 0-10 point scale, better to the right: K% up, BB% down. The scale starts at 0, so the part of
 *  a range that is worse (below 0) isn't drawn; the words above the bar always give the whole range. */
function Bar({ label, lo, mid, hi, better }: { label: string; lo: number; mid: number; hi: number; better: 1 | -1 }) {
  const a = Math.min(better * lo, better * hi) * 100, b = Math.max(better * lo, better * hi) * 100, m = better * mid * 100;   // points better
  const up = better === 1 ? "rise" : "fall", down = better === 1 ? "fall" : "rise";
  // never "0.1 to 0.1" or "0.0 to 0.1"
  const span = (x: number, y: number) => (x.toFixed(1) === y.toFixed(1) ? `about ${x.toFixed(1)}` : x.toFixed(1) === "0.0" ? `up to ${y.toFixed(1)}` : `${x.toFixed(1)} to ${y.toFixed(1)}`);
  const text = a >= 0 ? `${label} could ${up} ${span(a, b)} points`
    : b <= 0 ? `${label} could ${down} ${span(-b, -a)} points`
    : `${label} could ${down} up to ${(-a).toFixed(1)} or ${up} up to ${b.toFixed(1)} points`;
  const x = (v: number) => (Math.min(SCALE, Math.max(0, v)) / SCALE) * 100;
  return (
    <div className="pj-bar">
      <span className="pj-bl">{text}</span>
      <span className="pj-track" aria-hidden="true">
        <i style={{ left: `${x(a)}%`, width: `${Math.max(0.6, x(b) - x(a))}%` }} />
        <b style={{ left: `${x(m)}%` }} />
      </span>
    </div>
  );
}

function Row({ l, biggest }: { l: LeverResult; biggest?: boolean }) {
  const r = l.ranges!;
  const sample = l.evidence === "HS data" ? `HS data, an association, not a promise · ${l.n} PitchIQ-called ${l.pitch} pitches` : `Measured · ${l.n} PitchIQ-called ${l.pitch} pitches`;
  return (
    <li className={`pj-row${biggest ? " pj-big" : ""}`}>
      <div className="pj-rh">
        <h4>{LEVER_TITLE[l.lever](l.pitch)}</h4>
        {l.status === "early" ? <span className="pj-early">early (shows from {l.min})</span> : null}
      </div>
      <p className="pj-meta">{sample}. {LEVER_WHAT[l.lever][0].toUpperCase() + LEVER_WHAT[l.lever].slice(1)}.</p>
      <p className="pj-range"><span className="pj-rl">Range</span> {runsWords(r.runs_per_7.lo, r.runs_per_7.hi)}</p>
      <Bar label="Strikeouts" lo={r.K_pct.lo} mid={r.K_pct.mid} hi={r.K_pct.hi} better={1} />
      <Bar label="Walks" lo={r.BB_pct.lo} mid={r.BB_pct.mid} hi={r.BB_pct.hi} better={-1} />
      <Scale />
      {l.lever === "command" && l.top && l.top.length ? <p className="pj-meta">Most of the balls it could save come at {list(l.top)}.</p> : null}
    </li>
  );
}
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** the shared 0-10 point axis, under each row's bars at the same width, so every bar reads against it (review 2) */
function Scale() {
  return (
    <div className="pj-scale" aria-hidden="true">
      <span className="pj-bl" />
      <span className="pj-ticks">{[0, 2, 4, 6, 8, 10].map((t) => <i key={t} style={{ left: `${t * 10}%` }}>{t}</i>)}</span>
    </div>
  );
}

export function ProjectedCard({ s, howHref }: { s: Extract<ProjectedState, { show: true }>; howHref: string }) {
  const P: Projection | null = s.state === "result" ? s.data : null;
  const shown = P ? P.levers.filter((l) => l.ranges) : [];
  const few = P ? P.levers.filter((l) => !l.ranges) : [];
  const [first, ...rest] = shown;
  return (
    <section className="pd-card w12 pj" aria-labelledby="h-proj">
      <div className="pj-head">
        <div className="pj-title"><h2 id="h-proj">Projected</h2><span className="pj-tag">Estimate</span></div>
        <Link href={howHref} scroll={false} className="pj-how" id="pj-how">How we estimate this</Link>
      </div>
      <p className="sub">What one better thing on one pitch could change, worked out from his own at-bats. Estimates, not promises (dashed and hatched here means estimated, not measured).
        {s.state === "result" ? <> {s.stale ? `From ${day(s.built_at)}: the latest update didn't finish, so this is the last good one.` : `Updated ${day(s.built_at)}.`}</> : null}</p>
      {s.state === "error" ? <p className="pj-none" role="status">Projected couldn&apos;t be read just now. Try again in a moment.</p> : first ? (
        <>
          <p className="pj-meta">Strikeouts and walks are in points of batters faced, all on one 0 to 10 scale, better to the right.</p>
          <h3 className="pj-h3">Biggest lever</h3>
          <ul className="pj-rows"><Row l={first} biggest /></ul>
          {rest.length ? <><h3 className="pj-h3">Also in range</h3><ul className="pj-rows">{rest.map((l) => <Row key={`${l.lever}:${l.pitch_id}`} l={l} />)}</ul></> : null}
        </>
      ) : (
        <p className="pj-none">Not enough yet. Projected starts from PitchIQ-called game pitches: command from {MIN_VIEW.command} of one pitch, missing bats and 2 mph from {MIN_VIEW.missing_bats}.</p>
      )}
      {few.length ? (
        <>
          {first ? <h3 className="pj-h3">Not enough yet</h3> : null}
          <ul className="pj-few">{few.map((l) => (
            <li key={`${l.lever}:${l.pitch_id}`}><span>{LEVER_TITLE[l.lever](l.pitch)}</span> <span className="pj-meta">{l.n} of {l.min} PitchIQ-called {l.pitch} pitches, not enough yet · {l.evidence === "HS data" ? "HS data" : "Measured"}</span></li>
          ))}</ul>
        </>
      ) : null}
    </section>
  );
}

/** "How we estimate this": what the card means, how often the ranges held in our tests, and what is assumed */
export function ProjectedHow({ closeHref }: { closeHref: string }) {
  const c = MEASURED_COVERAGE_VIEW;
  return (
    <Sheet label="How we estimate this" closeHref={closeHref} back="pj-how" alt="pj-how" focus={null}>
      <div className="pj-how-body">
        <p>Projected takes his own pitches, in the counts and against the hitters he actually faced, changes one thing on one pitch, and runs them again through the same chances the PitchIQ engine uses to call a game. It never changes the engine.</p>
        <h3>The three changes</h3>
        <ul>
          <li><b>Command, one grade better:</b> his strike grade on that pitch up 1. It shows from {MIN_VIEW.command} PitchIQ-called pitches of that pitch.</li>
          <li><b>Missing bats, one grade better:</b> his confidence grade on that pitch up 1. It shows from {MIN_VIEW.missing_bats}.</li>
          <li><b>2 mph faster</b> (fastballs only): from the association between speed and swings and misses in high school data, shown from {MIN_VIEW.velocity} fastballs. It&apos;s an association, not a promise.</li>
        </ul>
        <p>A row is marked early until it has twice its minimum. The biggest lever is the one that could save the most runs per 7 innings, with strikeouts and walks beside it.</p>
        <h3>How often the range held</h3>
        <p>We tested the ranges on simulated pitchers. The range held the true change about {c.command.lo}–{c.command.hi}% of the time for command and missing bats, and about {c.velocity.lo}–{c.velocity.hi}% of the time for 2 mph. Tested up to {c.command.tested_to} pitches.</p>
        <h3>What it assumes</h3>
        <ul>
          <li>Only PitchIQ-called V1.4 pitches are used.</li>
          <li>A coach&apos;s grade entry can be off: we model it as plus or minus one grade point.</li>
          <li>Velocity is a high school association, not a promise.</li>
        </ul>
        <p>Estimates, not promises. It shows what could change, not how to get there: that&apos;s a conversation between a pitcher and his coach.</p>
      </div>
    </Sheet>
  );
}
