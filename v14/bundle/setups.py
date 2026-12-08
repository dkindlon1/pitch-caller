"""V1.4 job 9, Part 1: add Drew's setups, pitch profiles and doors to the bundle (contract revision 14, section 5).

    python -m v14.bundle.setups        # -> $PITCHIQ_DATA/fits/v14/bundle/bundle_v14_job9.json + app/engine_v14_bundle.json

Nothing is refit. Every number comes from:
  - v14/job8/setups_measured.json (commit 468dd62c): the terms, their typical rates, landed log-odds shifts, aimed factors,
    in-play changes, pitch counts, stored values and ranges, the doors' stored values;
  - job 8's own value-stage outputs, read-only (Drew, Dec 7, after job 9's question): $PITCHIQ_DATA/fits/v14/job8/value.json
    (each term's count-mix outcome worth vbar, and vbar_hs for the HS rows) and main.json (the HS shifts and HS typical rates
    of setups 3, 4 and 5, both splits). setups_measured.json does not carry these. With every pull weight at 1 the code below
    gives back job 8's stored values (checked: pro within 5e-4 per 100, the JSON's 6-digit rounding; HS exact);
  - the bundle's existing `k`;
  - the prompt: setup_start_runs 0.0017 (setup 9's stored value, 0.17 runs per 100 payoff pitches).
The base bundle is the job 10g first-stage bundle (hash 60252d8f...: the job 5 bundle with the base refit and pieces.p6_whiff); every
field it has is kept as it is.

Job 10f (Drew, Dec 7: D1-D5 option a): the setup 6 tag pairs (setup 6 `bonus` terms) are pooled toward their kind pair
before they go in. v14/bundle/tagpool.py pulls each tag pair's five landed shifts and its in-play change toward zero by
B = T / (T + s^2), T the spread of the tag pairs measured from the terms themselves; the pooled numbers then take the
place of the raw ones in the lines below (`dp`, `dL`), count pull included. value_stored*, the check that the unpulled
value gives back job 8's stored value, and the scale's `stored` stay on the raw numbers. Every other term is as before.
    python -m v14.bundle.setups --no-pool   # the raw numbers, as before job 10f (for job 10f's proof only)
"""
import argparse
import json
import os

import numpy as np

from hitter_data.v14_common import DATA, ROOT
from v14.bundle.build import bundle_hash, clean, code_commit
from v14.bundle.common import OUT, log
from v14.bundle.tagpool import pool_terms

MEASURED = os.path.join(ROOT, "v14", "job8", "setups_measured.json")
J8 = os.path.join(DATA, "fits", "v14", "job8")
BASE_BUNDLE = os.path.join(OUT, "bundle_v14.json")
BASE_HASH = "60252d8ffe3f52c1ca4488dddff65012d91f031b613b12d942fe12c0f3a952e3"
OUT_BUNDLE = os.path.join(OUT, "bundle_v14_job9.json")
APP_COPY = os.path.join(ROOT, "app", "engine_v14_bundle.json")
REPORT_JSON = os.path.join(OUT, "setups_job9_build.json")

OUTC = ("ball", "hbp", "called", "whiff", "foul", "inplay")
SHIFT = (0, 2, 3, 4, 5)                          # job 1's `shifted`: no shift on hbp
SETUP_START_RUNS = 0.0017                        # prompt: setup 9's stored value, 0.17 runs per 100 payoff pitches
START_SETUPS = (1, 2, 3, 4, 7, 9)
FB, OFF, BRK = ["FB", "SI", "FC"], ["SL", "CB", "CH"], ["SL", "CB"]
KINDS6 = ["FB", "SI", "FC", "SL", "CB", "CH"]
DOOR_COUNTS = ["0-1", "0-2", "1-1", "1-2", "2-2"]


def shifted(p, b):
    """job 1's `shifted` exactly as job 8's value stage (_shift_vec): log-odds shift on five outcomes, then one rescale"""
    q = np.array(p, float)
    for o in SHIFT:
        pc = min(max(p[o], 1e-12), 1 - 1e-9)
        q[o] = 1.0 / (1.0 + np.exp(-(np.log(pc / (1 - pc)) + b[o])))
    return q / q.sum()


def pair(setup, payoff, side="any"):
    return dict(setup=setup, payoff=payoff, side=side)


def part_a_shape(t):
    """job 8's Part A table (v14/job8/run.py term_list / term_rows) as data the engine reads"""
    s, role, nm = t["setup"], t["role"], t["name"]
    it = t["payoff_region"]
    sp = dict(kinds=None, tags=None, area=None, strikes=None, count=None, result=None, pitches=1)
    pa = dict(kinds=None, tags=None, intent=None, count=None)
    pairs = None
    if s in (1, 2):
        sp.update(kinds=FB, area="up" if s == 1 else "in")
        pa.update(kinds=OFF, intent=it)
        if role == "bonus" and s == 1:
            pairs = [pair("FB rides", x) for x in ("CB 12-6", "CH drop", "CH split")]
        if role == "bonus" and s == 2:
            pairs = [pair("FB runs", "SL sweeper", "same"), pair("SI run", "SL sweeper", "same"),
                     pair("FC hard", "CH fade", "opp")]
    elif s == 3:
        sp.update(kinds=FB)
        pa.update(kinds=["CH"])
        if role == "bonus":
            pairs = [pair("FB runs", "CH fade"), pair("SI run", "CH fade"), pair("FB rides", "CH drop")]
    elif s == 4:
        sp.update(kinds=OFF, pitches=2)
        pa.update(kinds=FB)
        if role == "bonus":
            pairs = [pair(None, "FB rides")]
    elif s == 5:
        sp.update(kinds=FB)
        pa.update(kinds=FB)
    elif s == 6 and role == "base":
        a, b = nm.split(": ")[1].split(" -> ")
        sp.update(kinds=[a])
        pa.update(kinds=[b])
    elif s == 6:
        a, b = nm.split(": ")[1].split(" -> ")
        sp.update(kinds=[a.split(" ")[0]])
        pa.update(kinds=[b.split(" ")[0]])
        pairs = [pair(a, b)]
    elif s == 7:
        sp.update(kinds=FB, area="zone_up", strikes=2)
        pa.update(kinds=FB, intent="chase_up")
        if role == "bonus":
            pairs = [pair("FB rides", "FB rides")]
    elif s == 9:
        sp.update(kinds=BRK, count="0-0", result="called")
        pa.update(kinds=KINDS6, count="0-1")
    else:
        raise SystemExit(f"unknown Part A term {nm}")
    if pairs:
        sp["tags"] = sorted({p["setup"] for p in pairs if p["setup"]}) or None
        pa["tags"] = sorted({p["payoff"] for p in pairs})
    return sp, pa, pairs


def term_id(t):
    nm, s, role = t["name"], t["setup"], t["role"]
    if s in (1, 2):
        return f"s{s}_{role}_{t['payoff_region']}"
    if s == 6:
        a, b = nm.split(": ")[1].split(" -> ")
        return f"s6_{a.replace(' ', '.')}_{b.replace(' ', '.')}"
    return f"s{s}_{role}"


def main(pool=True):
    commit = code_commit()
    d = json.load(open(MEASURED, encoding="utf-8"))
    pooled = pool_terms(d["terms"])[0] if pool else {}                 # job 10f: setup 6 tag pairs with pitches
    V = json.load(open(os.path.join(J8, "value.json"), encoding="utf-8"))
    M = json.load(open(os.path.join(J8, "main.json"), encoding="utf-8"))
    base = json.load(open(BASE_BUNDLE, encoding="utf-8"))
    assert base["hash"] == BASE_HASH == bundle_hash(base), "base bundle is not the job 10g first-stage bundle"
    for k in ("setups", "profiles", "doors"):
        assert k not in base
    k = np.array(base["k"], float)
    kbar = float(k.mean())
    log(f"base bundle {BASE_HASH[:12]}; k = {k.tolist()}, mean {kbar:.4f}; {len(d['terms'])} terms, {len(d['doors'])} doors")

    setups, profiles, zero, check = [], [], [], []
    for j, t in enumerate(d["terms"]):
        n = int(t["pitches"])
        hs = t.get("value_source") == "HS"
        e = dict(n=n)
        if n == 0:
            zero.append(t["name"])
            e.update(ratio=[1.0] * 6, inplay_runs=0.0, value_pulled=0.0, value_pulled_lo=0.0, value_pulled_hi=0.0)
            stored, slo, shi = 0.0, 0.0, 0.0
        else:
            f = t["aimed_factor"]
            if hs:          # setups 3, 4, 5: HS shifts (mean of the two splits), HS typical rates, HS count mix (value stage)
                s_ = str(t["setup"])
                b = (np.array(M["hs"]["1"]["beta"][s_]) + np.array(M["hs"]["2"]["beta"][s_])) / 2
                p = (np.array(M["hs"]["1"]["rate"][s_]) + np.array(M["hs"]["2"]["rate"][s_])) / 2
                vbar = np.array(V["terms"][str(j)]["vbar_hs"])
            else:
                b = np.array([t["landed_logodds"].get(o, 0.0) for o in OUTC])
                p = np.array([t["typical_rate"][o] for o in OUTC])
                vbar = np.array(V["terms"][str(j)]["vbar"])
            dp = f * (shifted(p, b) - p)                                   # aimed change, all six outcomes (a chance)
            Lr = t["inplay_runs_per100_landed"]
            dL = 0.0 if Lr is None else f * Lr / 100.0                     # aimed in-play change, runs per ball in play
            dp_raw, dL_raw = dp, dL                                        # job 10f: unpulled and the stored check stay raw
            if j in pooled:                                                # job 10f: the pooled shifts and in-play change
                bq = np.array([pooled[j]["logodds"].get(o, 0.0) for o in OUTC])
                Lq = pooled[j]["inplay_per100"]
                dp = f * (shifted(p, bq) - p)
                dL = 0.0 if Lq is None else f * Lq / 100.0
            w = n / (n + k)
            ratio = (p + w * dp) / p
            if not np.all(ratio > 0):
                raise SystemExit(f"STOP: ratio <= 0 for {t['name']}: {ratio.tolist()}")
            unpulled = 100 * (dp_raw @ vbar + p[5] * dL_raw)
            pulled = 100 * ((w * dp) @ vbar + p[5] * w[5] * dL)
            stored = t["value_runs_per100_aimed"]
            slo, shi = t["range90_value"]
            check.append(abs(unpulled - stored))
            if hs:
                assert abs(unpulled - stored) < 1e-6, t["name"]
            sc = pulled / stored if stored != 0 else w[5]
            lo, hi = sorted((slo * sc, shi * sc))
            e.update(ratio=ratio.tolist(), inplay_runs=float(w[5] * dL), value_pulled=float(pulled),
                     value_pulled_lo=float(lo), value_pulled_hi=float(hi))
        if t["part"] == "A":
            sp, pa, pairs = part_a_shape(t)
            row = dict(id=term_id(t), name=t["name"], number=t["setup"], setup=sp, payoff=pa, pairs=pairs,
                       side="any", kind=t["role"], **e, value_stored=stored, value_stored_lo=slo, value_stored_hi=shi,
                       hs_used=bool(hs))
            if t["setup"] in START_SETUPS:
                row["start_share"] = 1.0 - n / (n + kbar)
            setups.append(row)
        else:
            kind, tag = t["tags"].split(" ", 1)
            row = dict(id=None, kind=kind, tag=tag, applies=t["role"], n=n)
            if t["role"] == "platoon":
                row["side"] = "same" if t["side"] == "same side" else "opp"
                row["id"] = f"platoon_{kind}.{tag}_{row['side']}"
            elif t["role"] == "location":
                row["area"] = t["landing_area"] if t.get("landing_area") else t["payoff_region"].split("_")[1]
                row["id"] = f"location_{kind}.{tag}_{row['area']}"
            else:
                row["intent"] = t["payoff_region"]
                row["id"] = f"chase_{kind}.{tag}_{row['intent']}"
            row.update({x: e[x] for x in ("ratio", "inplay_runs", "value_pulled", "value_pulled_lo", "value_pulled_hi")})
            profiles.append(row)
    assert max(check) < 5e-4, f"unpulled value does not give back job 8's stored value (max diff {max(check)})"
    assert len({s["id"] for s in setups}) == len(setups) and len({p["id"] for p in profiles}) == len(profiles)
    dmap = {x["name"]: x for x in d["doors"]}
    doors = []
    for did, nm, kinds, spot in (("front", "front door, opposite side", ["SI"], "in"),
                                 ("back", "back door, opposite side", ["SL", "FC"], "away")):
        x = dmap[nm]
        doors.append(dict(id=did, kinds=kinds, side="opp", counts=DOOR_COUNTS, spot=spot,
                          value_stored=x["value_runs_per100_aimed"], value_stored_lo=x["range90_value"][0],
                          value_stored_hi=x["range90_value"][1]))
    b = dict(base)
    b.pop("hash")
    b["code_commit"] = commit
    b["settings"] = dict(base["settings"], setup_start_runs=SETUP_START_RUNS)
    b["setups"], b["profiles"], b["doors"] = setups, profiles, doors
    b = clean(b)
    b["hash"] = bundle_hash(b)
    for path in (OUT_BUNDLE, APP_COPY):
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            json.dump(b, fh, sort_keys=True, indent=1, allow_nan=False)
            fh.write("\n")
    rep = dict(base_hash=BASE_HASH, hash=b["hash"], code_commit=commit, kbar=kbar, zero_pitch_terms=zero,
               n_setups=len(setups), n_profiles=len(profiles), n_doors=len(doors), max_unpulled_vs_stored=max(check),
               pooled=bool(pool))
    json.dump(rep, open(REPORT_JSON, "w"), indent=1)
    log(f"tag pairs pooled: {pool} ({len(pooled)} rows)")
    log(f"setups {len(setups)}, profiles {len(profiles)}, doors {len(doors)}; {len(zero)} zero-pitch terms; "
        f"unpulled vs stored max {max(check):.2e}")
    log(f"bundle -> {OUT_BUNDLE} and {APP_COPY}; hash {b['hash']}")
    return b


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-pool", action="store_true", help="use the raw setup 6 tag-pair numbers (before job 10f)")
    main(pool=not ap.parse_args().no_pool)
