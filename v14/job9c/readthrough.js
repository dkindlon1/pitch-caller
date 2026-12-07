// V1.4 job 9c, check 4: writes v14/READTHROUGH_job9c.md (job 9b's 42 situations, same seed) and v14/job9c/readthrough.json.
//   node v14/job9c/readthrough.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const B = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
const { cases, N_JOB6, SEED } = require('../job9/cases.js');
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const TERM = Object.fromEntries(B.setups.map((t) => [t.id, t]));
const aimTxt = (a) => (!a ? 'no aim' : a.intent === 'strike' ? (a.spot ? `aimed ${a.spot.replace('_', ' ')}` : 'aimed at the zone') : `aimed ${INT[a.intent]}`);
const NUM = Object.fromEntries(B.setups.map((t) => [t.id, t.number]));
const out = [];
let md = `# V1.4 job 9c: read-through for Drew (back to the missed pitch beats starting a setup; no default setup spot)

**Every row is proposed. Drew grades them; nothing here is marked right or wrong.** Engine \`app/engine_v14.js\`
(${E.CODE_VERSION}), bundle \`${B.hash.slice(0, 12)}…\`, seed ${SEED} for every call. Situations 1–${N_JOB6} are job 6's
(set-up unchanged: the game log holds earlier hitters' pitches, so this at-bat has no pitch before and no setup can
finish; a call can still start a setup or be a door). Situations ${N_JOB6 + 1}–${cases.length} are new: this hitter's
at-bat is in the log with where each pitch was aimed.

Each row: the situation; **this at-bat's log**; **the call** with its spot and where the spot came from (door, setup,
pro data, coach); **the label line** the coach would see; **the close list** (every call within 0.010 runs of the best,
marked ✔fin when it finishes a setup and ▶start when it starts one, with its draw chance inside the pool the draw was
made among); the reason line. Job 9b rules (contract revision 15): a setup starts only at counts other than 2-0, 2-1,
3-0, 3-1, without pitch-around, outside a decided game, with a valid payoff pitch (available, working, contrasting) and a
locatable setup pitch; it finishes only with contrast (and with a strike at 2-0, 2-1, 3-0, 3-1); a setup already finished
against this hitter this game no longer narrows the draw. Job 9c (revision 16): between finishing and starting a setup
comes going back to a pitch he missed (↺missed: piece 4 applies, he whiffed at that HS kind earlier this game); a setup
start sets a spot only when his shapes point one way.

`;
cases.forEach(([title, words, s, coach], i) => {
  const r = E.call_v14(JSON.parse(JSON.stringify(s)), B, SEED, coach);
  const inAb = [];
  for (let j = s.game_log.length - 1; j >= 0 && s.game_log[j].hitter_id === s.hitter.id; j--) inAb.unshift(s.game_log[j]);
  const d = r.draw;
  const used = new Set(d.used);
  const pool = d.among === 'finishes' ? d.close.filter((c) => c.finishes.some((id) => !used.has(NUM[id])))
    : d.among === 'missed' ? d.close.filter((c) => c.missed)
    : (d.among === 'starts' ? d.close.filter((c) => c.starts.some((n) => !used.has(n))) : d.close);
  const ptot = pool.reduce((a, c) => a + c.weight, 0);
  const inPool = new Set(pool.map((c) => c.pitch + '|' + c.intent));
  const closeTxt = d.close.map((c) => {
    const m = (c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : '') + (c.missed ? ' ↺missed' : '') + (c.starts.length ? ` ▶start ${c.starts.join(',')}` : '');
    return `${c.pitch} ${INT[c.intent]}${m} ${inPool.has(c.pitch + '|' + c.intent) ? pct(c.weight / ptot) : '(not drawn: outside the pool)'}`;
  }).join('; ');
  md += `## ${i + 1}. ${title} — proposed\n${words}\n\n`;
  md += `- This at-bat's log: ${inAb.length ? inAb.map((e) => `${e.pitch} (${e.kind}) ${aimTxt(e.aim)}, ${e.result}`).join(' → ') : 'none (first pitch of the at-bat in the log)'}\n`;
  md += `- **Call: ${r.call.pitch}, ${INT[r.call.intent]}**${r.call.spot ? `, spot **${r.call.spot.replace('_', ' ')}** (${r.call.spot_source})` : ', no spot'}\n`;
  md += `- Label: ${r.why.setup.line ? `"${r.why.setup.line}"` : 'none'}\n`;
  md += `- Close list (draw among: ${d.among}): ${closeTxt}\n`;
  md += `- Reason line: "${r.why.line}"\n`;
  if (r.why.setup.location) md += `- Location detail (information only): best area for this shape ${r.why.setup.location.area} (${r.why.setup.location.value_pulled.toFixed(3)} runs per 100)\n`;
  const notes = r.why.notes.filter((n) => !/7-inning game/.test(n));
  if (notes.length) md += `- Notes: ${notes.join(' ')}\n`;
  md += '\n';
  const narrowed = d.among !== 'all' && pool.length < d.close.length;
  const fin = r.why.setup.finishes ? TERM[r.why.setup.finishes] : null;
  out.push({ n: i + 1, title, call: `${r.call.pitch} ${r.call.intent}`, among: d.among, narrowed, finishes: r.why.setup.finishes,
    starts: r.why.setup.starts, door: r.why.setup.door, spot: r.call.spot, spot_source: r.call.spot_source,
    fin_stored: fin ? [fin.value_stored, fin.value_stored_lo, fin.value_stored_hi] : null,
    start_stored: r.why.setup.starts ? [TERM[r.why.setup.starts].value_stored, TERM[r.why.setup.starts].value_stored_lo, TERM[r.why.setup.starts].value_stored_hi] : null });
});
md += `---\nEvery result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.\n`;
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job9c.md'), md);
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(out, null, 1));
console.log(out.slice(N_JOB6).map((o) => `${o.n} ${o.title}: ${o.call} ${o.spot || ''}(${o.spot_source}) among ${o.among}${o.narrowed ? ' NARROWED' : ''} fin ${o.finishes} start ${o.starts} door ${o.door}`).join('\n'));
