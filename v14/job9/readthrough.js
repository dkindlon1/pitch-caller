// V1.4 job 9, Part 5.3: writes v14/READTHROUGH_job9.md (the job 6 situations plus 10 new ones that set up setups 1, 2, 3,
// 4, 7, 9 and both doors) and v14/job9/readthrough.json (for the report's Part 3 list).
//   node v14/job9/readthrough.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'app', 'engine_v14.js'));
const B = E.load_bundle(fs.readFileSync(path.join(ROOT, 'app', 'engine_v14_bundle.json'), 'utf8'));
const { cases, N_JOB6, SEED } = require('./cases.js');
const INT = { strike: 'strike', chase_up: 'chase up', chase_down: 'chase down (in the dirt)', chase_away: 'chase away' };
const pct = (x) => (100 * x).toFixed(1) + '%';
const TERM = Object.fromEntries(B.setups.map((t) => [t.id, t]));
const aimTxt = (a) => (!a ? 'no aim' : a.intent === 'strike' ? (a.spot ? `aimed ${a.spot.replace('_', ' ')}` : 'aimed at the zone') : `aimed ${INT[a.intent]}`);
const out = [];
let md = `# V1.4 job 9: read-through for Drew (setups, profiles and doors)

**Every row is proposed. Drew grades them; nothing here is marked right or wrong.** Engine \`app/engine_v14.js\`
(${E.CODE_VERSION}), bundle \`${B.hash.slice(0, 12)}…\`, seed ${SEED} for every call. Situations 1–${N_JOB6} are job 6's
(set-up unchanged: the game log holds earlier hitters' pitches, so this at-bat has no pitch before and no setup can
finish; a call can still start a setup or be a door). Situations ${N_JOB6 + 1}–${cases.length} are new: this hitter's
at-bat is in the log with where each pitch was aimed.

Each row: the situation; **this at-bat's log**; **the call** with its spot and where the spot came from (door, setup,
pro data, coach); **the label line** the coach would see; **the close list** (every call within 0.010 runs of the best,
marked ✔fin when it finishes a setup and ▶start when it starts one, with its draw chance inside the pool the draw was
made among); the reason line.

`;
cases.forEach(([title, words, s, coach], i) => {
  const r = E.call_v14(JSON.parse(JSON.stringify(s)), B, SEED, coach);
  const inAb = [];
  for (let j = s.game_log.length - 1; j >= 0 && s.game_log[j].hitter_id === s.hitter.id; j--) inAb.unshift(s.game_log[j]);
  const d = r.draw;
  const pool = d.among === 'finishes' ? d.close.filter((c) => c.finishes.length) : (d.among === 'starts' ? d.close.filter((c) => c.starts.length) : d.close);
  const ptot = pool.reduce((a, c) => a + c.weight, 0);
  const inPool = new Set(pool.map((c) => c.pitch + '|' + c.intent));
  const closeTxt = d.close.map((c) => {
    const m = (c.finishes.length ? ` ✔fin ${c.finishes.join('+')}` : '') + (c.starts.length ? ` ▶start ${c.starts.join(',')}` : '');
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
fs.writeFileSync(path.join(ROOT, 'v14', 'READTHROUGH_job9.md'), md);
fs.writeFileSync(path.join(__dirname, 'readthrough.json'), JSON.stringify(out, null, 1));
console.log(out.slice(N_JOB6).map((o) => `${o.n} ${o.title}: ${o.call} ${o.spot || ''}(${o.spot_source}) among ${o.among}${o.narrowed ? ' NARROWED' : ''} fin ${o.finishes} start ${o.starts} door ${o.door}`).join('\n'));
