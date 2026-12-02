// where V1.3's worst-case time goes: node --cpu-prof on the pace.js 8-pitch D3 state
const E = require(__dirname + "/../../app/engine.js");
E.init(JSON.parse(require("fs").readFileSync(__dirname + "/../../app/engine_data.json", "utf8")));
const V = E.v08, P = E.Pitch;
const KINDS = [["Fastball","FB","rides",86],["Slider","SL","tight",78],["Changeup","CH","fade",78],["Curveball","CB","12-6",72],["Sinker","SI","run",85],["Cutter","FC","hard",83],["Splitter","CH","split",80],["Sweeper","SL","sweeper",76]];
const ars = KINDS.map(([name,kind,shape,velo],i)=>P({name,kind,grade:3,command:3,conf:i%2?0.52:0.8,shape,velo}));
const landing = {}; for (const p of ars) landing[p.name]=[3,9];
const s0 = E.Situation({balls:0,strikes:0,outs:1,bases:[false,false,false],level:"college_d3",inning:6,margin:0,landing_today:landing,timing:{FB:0.6}});
let t=Date.now(); const tab = V.solveTable(ars, s0); const ts=Date.now()-t;
t=Date.now(); V.callV08(ars, Object.assign({}, s0, {balls:3,strikes:1}), {tab, rng:()=>0.5}); const tc=Date.now()-t;
// same state with no band pitches and no landing: how much is the band/fade blending?
const ars2 = KINDS.map(([name,kind,shape,velo])=>P({name,kind,grade:3,command:3,conf:0.8,shape,velo}));
const s1 = E.Situation({balls:0,strikes:0,outs:1,bases:[false,false,false],level:"college_d3",inning:6,margin:0});
t=Date.now(); const tab2 = V.solveTable(ars2, s1); const ts2=Date.now()-t;
t=Date.now(); V.callV08(ars2, Object.assign({}, s1, {balls:3,strikes:1}), {tab:tab2, rng:()=>0.5}); const tc2=Date.now()-t;
console.log(JSON.stringify({worst:{solve_ms:ts, call_ms:tc}, no_band_no_landing:{solve_ms:ts2, call_ms:tc2}}));
