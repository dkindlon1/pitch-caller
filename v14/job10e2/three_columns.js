// V1.4 job 10e2 (measuring only): the three columns, (a) filter on | (b) filter off | (c) starts only label.
//   node v14/job10e2/three_columns.js --dir v14/job10e2
// Reads summary.json, atbats.md, readthrough.json, b4grid.json and threeball.json in --dir; writes three_columns.md there.
// Judges nothing. Every cell is "World P / World R" unless said. The reference version `none` is left out.
'use strict';
const fs = require('fs');
const path = require('path');

const A = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith('--') || i + 1 >= argv.length) throw new Error('usage: --dir <dir>');
  A[argv[i].slice(2)] = argv[i + 1];
}
if (!A.dir) throw new Error('--dir is required');
const D = A.dir;
const readJ = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const S = readJ('summary.json'), RT = readJ('readthrough.json'), B4 = readJ('b4grid.json'), TB = readJ('threeball.json');
const ATB = fs.readFileSync(path.join(D, 'atbats.md'), 'utf8');
const V = ['on', 'off', 'startlabel'];
const HEAD = '| | (a) filter on | (b) filter off | (c) starts only label |\n|---|---|---|---|';
const pct = (x) => (isFinite(x) ? (100 * x).toFixed(1) + '%' : '—');
const sh = (o) => pct(o.num / o.den);
const W = (f) => V.map((v) => `${f(S.worlds.P[v], 'P', v)} / ${f(S.worlds.R[v], 'R', v)}`).join(' | ');
const row = (label, f) => `| ${label} | ${W(f)} |`;
const CL = 'the count and the last pitch';

let md = `# V1.4 job 10e2: the three columns

${S.run ? `Run inputs: engine sha256 ${S.run.engine_sha256} (${S.run.code_version}); bundle own hash ${S.run.bundle_hash}; commit ${S.run.commit}.` : ''}

(a) filter on (the engine as it is; ruling C1) | (b) filter off (only going back to a missed pitch narrows the draw) |
(c) starts only label (finishing a setup and the missed pitch narrow the draw; starting a setup only labels the call).
Every cell is World P / World R unless said. Nothing here is judged. The reference version \`none\` (nothing narrows) is in
\`tables.md\` and \`atbats.md\`, not here.

## 1. Job 10e's answer table (from \`summary.json\`; \`tables.md\` sections A1, A2, F, B, C, E)

${HEAD}
${row("Drew's guesser as a scout (knows the count and the last pitch), all pitches", (c) => sh(c.scout[CL].all))}
${row('The same guesser learning in the game', (c) => sh(c.learner.all))}
${row('The scout on the first pitch of an at-bat', (c) => sh(c.scout[CL].first))}
${row('The scout from pitch 2 on', (c) => sh(c.scout[CL].later))}
${row('The count-only scout from pitch 2 on', (c) => sh(c.scout['the count'].later))}
${row('All calls: the pool is one kind', (c) => pct(c.pool.one_kind / c.pool.n))}
${row('All calls: mean largest kind chance', (c) => (c.pool.max_kind / c.pool.n).toFixed(3))}
${row('3-2: the pool is one call', (c) => pct(c.c32.one_call / c.c32.n))}
${row('3-2: the pool is one kind', (c) => pct(c.c32.one_kind / c.c32.n))}
${row('3-2: the close list is one kind (before any narrowing)', (c) => pct(c.c32.close_one_kind / c.c32.n))}
${row('Fastball share of calls (FB, SI, FC)', (c) => pct(c.gen.fast / c.gen.pitches))}
${row('Pitches per at-bat', (c) => (c.gen.pitches / c.gen.at_bats).toFixed(2))}

## 2. Pool concentration (from \`summary.json\`; \`tables.md\` section B)

${HEAD}
${['finishes', 'missed', 'starts'].map((g) => row(`Calls narrowed by \`${g}\`: count (share)`, (c) => `${c.pool.narrowed[g] || 0} (${pct((c.pool.narrowed[g] || 0) / c.pool.n)})`)).join('\n')}
${row('"Made sure by the narrowing" (close list two or more kinds, pool one kind): count (share)', (c) => { const n = ['finishes', 'missed', 'starts'].reduce((x, g) => x + (c.pool.made_sure[g] || 0), 0); return `${n} (${pct(n / c.pool.n)})`; })}

## 3. By time through the order (from \`summary.json\`; \`tables.md\` section A3)

${HEAD}
${[1, 2, 3].map((t) => row(`Scout (count and last pitch), time ${t}`, (c) => sh(c.scout[CL].tt[t]))).join('\n')}
${[1, 2, 3].map((t) => row(`In-game learner, time ${t}`, (c) => sh(c.learner.tt[t]))).join('\n')}

## 4. Same state, same seed (table D on the \`on\` path; from \`summary.json\` \`paired\`; \`tables.md\` section D)

${HEAD}
${(() => {
  const P = (f) => ['on', 'off', 'startlabel'].map((v) => (v === 'on' ? '—' : `${f(S.paired.P[v])} / ${f(S.paired.R[v])}`)).join(' | ');
  const out = [];
  out.push(`| Calls on the \`on\` path (the same calls for every column) | ${S.paired.P.off.n} / ${S.paired.R.off.n} | ${S.paired.P.off.n} / ${S.paired.R.off.n} | ${S.paired.P.startlabel.n} / ${S.paired.R.startlabel.n} |`);
  out.push(`| Different pitch or intent from (a): count (share) | ${P((d) => `${d.diff_call} (${pct(d.diff_call / d.n)})`)} |`);
  out.push(`| Different kind from (a): count (share) | ${P((d) => `${d.diff_kind} (${pct(d.diff_kind / d.n)})`)} |`);
  ['finishes', 'missed', 'starts', 'not narrowed'].forEach((g) => {
    out.push(`| (a) call ${g === 'not narrowed' ? 'not narrowed' : 'narrowed by `' + g + '`'}: calls; different pitch or intent; different kind | ${P((d) => { const x = d.by_group[g]; return `${x.n}; ${x.diff_call}; ${x.diff_kind}`; })} |`);
  });
  return out.join('\n');
})()}

## 5. The at-bat check's five lines (2,000 at-bats; one cell each; from \`atbats.md\`)

${HEAD}
${ATB.split('\n').filter((l) => /^\| (Pitches|Right after|At-bats with|Guess share|Same, at-bat)/.test(l)).map((l) => { const c = l.split('|').map((x) => x.trim()); return `| ${c[1]} | ${c[2]} | ${c[3]} | ${c[5]} |`; }).join('\n')}

## 6. Fastball then changeup, right after a fastball swing-and-miss or foul (section G; from \`summary.json\` key \`g\`; \`tables.md\` section G)

Each line as **open** (setup 3 not used yet) / **used** ("(he's seen this one)") / **all**.

${HEAD}
${['open', 'used', 'all'].map((x) => row(`Calls finishing setup 3, ${x}: count (share of calls)`, (c) => `${c.g.fin[x]} (${pct(c.g.fin[x] / c.g.n)})`)).join('\n')}
${['open', 'used', 'all'].map((x) => [['whiff', 'swing-and-miss'], ['foul', 'foul']].map(([k, nm]) => row(`Of them (${x}), right after a fastball-kind ${nm}: count (share)`, (c) => `${c.g.fin_prev[x][k]} (${pct(c.g.fin_prev[x][k] / c.g.fin[x])})`)).join('\n')).join('\n')}
${row('Pitches right after a fastball-kind whiff or foul: count', (c) => c.g.after.both)}
${['open', 'used', 'all'].map((x) => row(`… whose call finishes setup 3, ${x}: count (share)`, (c) => `${c.g.after_fin.both[x]} (${pct(c.g.after_fin.both[x] / c.g.after.both)})`)).join('\n')}
${['open', 'used', 'all'].map((x) => [['whiff', 'whiff'], ['foul', 'foul']].map(([y, nm]) => row(`For those calls (${x}, after a ${nm}): what the missed group would have called`, (c) => mixN(c.g.g5[y][x].pick))).join('\n')).join('\n')}

## 7. B4 (job 10d's grid; one cell per version, no World split; from \`b4grid.json\`)

| Arsenal | Count | Version | CU | WHOLE | OPEN | OPEN, off-speed called | FS | Changed from (a) |
|---|---|---|---|---|---|---|---|---|
${(() => {
  const VN = { on: '(a) filter on', off: '(b) filter off', startlabel: '(c) starts only label' };
  const out = [];
  const line = (an, lab, x, v) => `| ${an} | ${lab} | ${VN[v]} | ${x.cu} | ${x.whole} | ${x.open} | ${x.open_off} | ${x.fs} | ${v === 'on' ? '—' : x.changed} |`;
  ['FB+SL', 'FB+CB'].forEach((an) => {
    ['0-1', '1-0', '1-1', '2-2'].forEach((cn) => V.forEach((v) => out.push(line(an, cn, B4.grid[an].cells[cn][v], v))));
    V.forEach((v) => out.push(line(an, '**8 counts where setups can start**', B4.grid[an].total8[v], v)));
  });
  ['FB+CH', 'FB+SL+CH'].forEach((an) => V.forEach((v) => out.push(line(an, '8 counts where setups can start', B4.grid[an].total8[v], v))));
  return out.join('\n');
})()}

## 8. Read-through (42 rows, same state, same seed; from \`readthrough.json\`; all rows proposed)

| | (b) filter off | (c) starts only label |
|---|---|---|
| Rows whose call (pitch, intent or spot) differs from (a) | ${(() => { const r = RT.filter((x) => x.off_call !== x.call || x.off_spot !== x.spot); return `${r.length}: ${r.map((x) => x.n).join(', ') || 'none'}`; })()} | ${(() => { const r = RT.filter((x) => x.sl_call !== x.call || x.sl_spot !== x.spot); return `${r.length}: ${r.map((x) => x.n).join(', ') || 'none'}`; })()} |
| Rows whose label differs from (a) | ${(() => { const r = RT.filter((x) => (x.off_label || null) !== (x.label_on || null)); return `${r.length}: ${r.map((x) => x.n).join(', ') || 'none'}`; })()} | ${(() => { const r = RT.filter((x) => (x.sl_label || null) !== (x.label_on || null)); return `${r.length}: ${r.map((x) => x.n).join(', ') || 'none'}`; })()} |

## 9. 3-0 / 3-1 (from \`threeball.json\`)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| The three checks (generated / games / read-through rows), all versions together | ${TB.checks.a ? 'ok' : 'FAIL'} / ${TB.checks.b ? 'ok' : 'FAIL'} / ${TB.checks.c ? 'ok' : 'FAIL'} | same | same |
| Generated 3-0 (2,000): calls that differ from (a) | — | ${TB.generated['3-0'].off.differ} | ${TB.generated['3-0'].startlabel.differ} |
| Generated 3-1 (2,000): calls that differ from (a) | — | ${TB.generated['3-1'].off.differ} | ${TB.generated['3-1'].startlabel.differ} |
| Game calls at 3-0 / 3-1 (each version's own path) | ${TB.games.on['3-0']} / ${TB.games.on['3-1']} | ${TB.games.off['3-0']} / ${TB.games.off['3-1']} | ${TB.games.startlabel['3-0']} / ${TB.games.startlabel['3-1']} |

Each version plays its own games, so after the first different call the games drift apart; table 4 compares calls in the same state with the same seed.
`;
function mixN(o) {
  const e = Object.entries(o).sort((x, y) => (x[0] === 'none' ? -1 : y[0] === 'none' ? 1 : y[1] - x[1] || (x[0] < y[0] ? -1 : 1)));
  return e.length ? e.map(([k, n]) => `${k} ${n}`).join(', ') : '—';
}
fs.writeFileSync(path.join(D, 'three_columns.md'), md);
console.log(md);
