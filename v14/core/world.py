"""V1.4 core, stage 1: the world model's new data, read from the desktop fits ($PITCHIQ_DATA/fits/v14/, never committed).

Everything here is derived at load time from the fit files, deterministically; nothing is tuned.

  count rates   HS: V1.4's pitcher-controlled model C (hs_outcome_v14.json), each count's rates pooled over kinds with
                real HS usage (usage_by_count_v14.json). College D1 / D2 / D3: the pitcher-controlled count tables
                (college_outcome_v14.json, B_avg). Both get the cross-level chain's borrowing (cross_level_v14.json:
                hierarchical minus separate centred count logit, per node). They enter the engine the way V1.3 calibrates
                its count layer: as the mean-preservation shifts (swing, whiff | swing, foul | contact, called strike |
                take), moved by exactly the V1.4 - V1.3 difference of the count rates (one Newton step from V1.3's
                solved scalars: V1.3's scalars already return V1.3's rates in the reference world).
  HS kinds      V1.4's kind multipliers (count x kind, pitcher-controlled) and velocity multipliers (relative and absolute
                bins, from the fit's node coefficients through the stack), in V1.3's pitch_velo form.
  landed today  HS slopes by node x kind x count group (landed_so_far_engine), with its covariate definition.
  wild pitches  MLB height x kind rates (wp_by_height_v14.json); level totals and catcher spread where measured.
  effects       the pre-registered estimates (prereg_results_v14.json, the fit seasons' estimate, <= 2024).
  usage         real usage by count (the hitter's prior and the usage check).
  miss spread   inferred SDs (target area size shown to the coach).
MLB keeps V1.3's count tables (no V1.4 refit at MLB yet).

job 6 (core 3): the outcome model is read from a season-split FIT SET (fits/v14/core3/<set>/, hitter_data.v14_core3_fit):
  le2024  the engine's fit (every season through 2024; 2025 never read): the default
  le2023  the calibration fit (checked on 2024)
chosen by V14_FITSET. Files a fit set does not refit (wild pitches, the pre-registered effects, the inferred miss spread)
come from fits/v14/ as before. HS and college rates are the fit's PREDICTIVE rates (p6_marginal / B_marg: averaged over
the pitcher, batter and game random effects), and each count x kind x node cell carries its own SE (cell_uncertainty).
"""
import copy
import json
import math
import os

import numpy as np

CK = [f"{b}-{k}" for b in range(4) for k in range(3)]          # ci = 3b + k
KINDS4 = ("Fastball", "Curveball", "Slider", "Change-Up")
NODES = ("swing", "whiff", "foul", "cstrike", "hbp")
TERM_OF = {"swing": "swing", "whiff": "whiff_sw", "foul": "foul_ct", "cstrike": "cs_take"}
MP_OUT = {"swing": "swing", "whiff": "whiff", "foul": "foul", "cstrike": "cstrike"}
ENGINE_KIND = {"FB": "Fastball", "SI": "Fastball", "FC": "Fastball", "SL": "Slider", "CB": "Curveball", "CH": "Change-Up"}
LEVEL_DATA = {"mlb": "MLB", "college": "D1", "college_d1": "D1", "college_d2": "D2", "college_d3": "D3", "hs": "HS",
              "travel": "HS"}
_CACHE = {}


def data_dir():
    return os.path.join(os.environ.get("PITCHIQ_DATA", r"C:\dev\pitchiq-data-final"), "fits", "v14")


DEFAULT_FITSET = "le2024"
CORE3_FILES = ("hs_outcome_v14.json", "college_outcome_v14.json", "cross_level_v14.json", "usage_by_count_v14.json",
               "sc_cells_v14.json", "kind_term_v14.json")


def fitset():
    """job 6: the season-split fit set the engine reads (V14_FITSET; 'base' = the job 5 files, fit through 2025)"""
    return os.environ.get("V14_FITSET", DEFAULT_FITSET)


def fit_path(name):
    fs = fitset()
    if fs != "base" and name in CORE3_FILES:
        p = os.path.join(data_dir(), "core3", fs, name)
        if not os.path.exists(p):
            raise FileNotFoundError(f"fit set {fs}: {p} missing (run hitter_data.v14_core3_fit)")
        return p
    return os.path.join(data_dir(), name)


def fit(name):
    if name not in _CACHE:
        with open(fit_path(name), encoding="utf-8") as f:
            _CACHE[name] = json.load(f)
    return _CACHE[name]


def hs_table_p6():
    """the HS engine rates per count x kind: the predictive (population-averaged) rates when the fit set has them"""
    t = fit("hs_outcome_v14.json")["table"]
    return t.get("p6_marginal") or t["p6_average_pitcher"]


def logit(p):
    p = min(max(float(p), 1e-12), 1 - 1e-12)
    return math.log(p / (1 - p))


def sig(x):
    return 1.0 / (1.0 + math.exp(-x))


# ===================================================================================================== stack algebra
def nodes_of(p6):
    """[ball, hbp, called, whiff, foul, inplay] -> node probabilities (swing, whiff|swing, foul|contact, cs|take,
    hbp|ball-or-hbp)"""
    b, h, c, w, f, i = p6
    sw = w + f + i
    take = b + h + c
    return np.array([sw, w / sw, f / (f + i), c / take, h / (b + h)])


def p6_of(n):
    sw, w, f, c, h = n
    take = 1 - sw
    bh = take * (1 - c)
    return np.array([bh * (1 - h), bh * h, take * c, sw * w, sw * (1 - w) * f, sw * (1 - w) * (1 - f)])


def lg(n):
    return np.array([logit(x) for x in n])


def ex(z):
    return np.array([sig(x) for x in z])


def pooled(base6, mult, use):
    """sum over kinds of usage x renormalised(base6 * the kind's six multipliers)"""
    out = np.zeros(6)
    for k, u in use.items():
        v = base6 * np.asarray(mult[k])
        out += u * v / v.sum()
    return out


def solve_base(target6, mult, use):
    """the pre-kind six rates whose usage-pooled, kind-multiplied rates equal target6 (Newton in node-logit space)"""
    z = lg(nodes_of(target6))
    tz = lg(nodes_of(target6))
    for _ in range(60):
        r = lg(nodes_of(pooled(p6_of(ex(z)), mult, use)))
        g = r - tz
        if np.abs(g).max() < 1e-13:
            break
        J = np.zeros((5, 5))
        for j in range(5):
            dz = z.copy()
            dz[j] += 1e-6
            J[:, j] = (lg(nodes_of(pooled(p6_of(ex(dz)), mult, use))) - r) / 1e-6
        z = z - np.linalg.solve(J, g)
    return z


# ===================================================================================================== count rates
def cross_adjust(level_data):
    """per count, per node: hierarchical minus separate centred logit (the cross-level chain's borrowing)"""
    cl = fit("cross_level_v14.json")
    out = {}
    for n in NODES:
        L = cl["nodes"][n]["levels"][level_data]
        out[n] = np.array(L["hierarchical"]["centred"]) - np.array(L["separate"]["centred"])
    return out


def hs_usage(ck):
    ks = fit("usage_by_count_v14.json")["levels"]["HS"]["all"][ck]["kind_share"]
    t = sum(ks[k] for k in KINDS4)
    return {k: ks[k] / t for k in KINDS4}


def hs_v14_pooled():
    """V1.4 HS per-count pooled six rates (model C at the average pitcher, no history today), with cross-level borrowing"""
    p6a = hs_table_p6()
    adj = cross_adjust("HS")
    out = {}
    for ci, ck in enumerate(CK):
        u = hs_usage(ck)
        v = np.zeros(6)
        for k in KINDS4:
            r = p6a[ck][k]
            v += u[k] * np.array([r["ball"], r["hbp"], r["called"], r["whiff"], r["foul"], r["inplay"]])
        z = lg(nodes_of(v / v.sum())) + np.array([adj[n][ci] for n in NODES])
        out[ck] = p6_of(ex(z))
    return out


def hs_v13_targets():
    """V1.3's shipped HS count-layer per-count six rates (the candidate its mean preservation was solved to)"""
    root = os.path.dirname(data_dir())
    j = json.load(open(os.path.join(root, "count_layer", "hs_sep_thru2025.json"), encoding="utf-8"))
    return {ck: np.array(j["count"][ck]["p6"], float) / sum(j["count"][ck]["p6"]) for ck in CK}


REF_KINDS = (("Fastball", "FB"), ("Curveball", "CB"), ("Slider", "SL"), ("Change-Up", "CH"))


def engine_ref(E, level="hs"):
    """the engine's per-kind and usage-pooled six rates per count in a fixed reference world: an average pitcher (grade 3,
    command 3, confidence 0.8, no entered speed) with a four-pitch arsenal, every V1.3 grid target equally (chase only
    where allowed), both batter sides equally, bases empty, no outs, no history. Only DIFFERENCES between two engine
    states in this world are used, so the choice of world mostly cancels."""
    import engine as v13
    ars = [v13.Pitch(name=k, kind=c, grade=3, command=3, conf=0.8) for k, c in REF_KINDS]
    E.resolve_speeds(ars)
    per, pool = {}, {}
    for ci, ck in enumerate(CK):
        b, k = ci // 3, ci % 3
        qs = [q for q in E.QUADS if not (q == "chase" and (b, k) in ((3, 0), (3, 1)))]
        u = hs_usage(ck)
        acc = {}
        for kname, p in zip(KINDS4, ars):
            v = np.zeros(6)
            for same in (True, False):
                s = E.Situation(balls=b, strikes=k, outs=0, bases=(False, False, False), level=level, same_side=same)
                for q in qs:
                    o = E.outcome_probs(p, q, s, ars)
                    v += np.array([o["ball"] + o["wp_ball"], o["hbp"], o["cstrike"], o["whiff"], o["foul"],
                                   o["weak"] + o["solid"] + o["hard"]])
            acc[kname] = v / v.sum()
        per[ck] = acc
        pool[ck] = sum(u[kk] * acc[kk] for kk in KINDS4)
    return per, pool


def hs_kind_and_mp(E, log=print):
    """(new pitch_velo kind block, HS mean-preservation shifts {ck: {node: dlogit}}), solved through the engine:
      kind_k = V1.3's kind multiplier x V1.4's kind ratio / the V1.3 engine's own kind ratio (so the engine's kind ratios
               become V1.4's, without counting the engine's own off-speed landing penalty twice)
      shifts : Newton on the four scalars per count so the engine's pooled reference rates move from the V1.3 engine's by
               exactly V1.4's pooled rates minus V1.3's targets (node logits)"""
    pv = E.TABLES["count"]["levels"]["hs"]["pitch_velo"]
    pv13 = copy.deepcopy(pv["kind"])
    km14 = fit("hs_outcome_v14.json")["table"]["kind_multipliers"]
    per13, pool13 = engine_ref(E)
    newk = copy.deepcopy(pv13)
    for ck in CK:
        for k in KINDS4:
            r13 = per13[ck][k] / pool13[ck]
            newk[ck][k] = (np.asarray(pv13[ck][k]) * np.asarray(km14[ck][k]) / r13).tolist()
    pv["kind"] = newk
    t13, t14 = hs_v13_targets(), hs_v14_pooled()
    goal = {ck: (lg(nodes_of(pool13[ck])) + lg(nodes_of(t14[ck])) - lg(nodes_of(t13[ck])))[:4] for ck in CK}
    mp0 = copy.deepcopy(E.TABLES["mp"])
    d = {ck: np.zeros(4) for ck in CK}

    def rates(dd):
        mp = copy.deepcopy(mp0)
        for ck in CK:
            for i, n in enumerate(("swing", "whiff", "foul", "cstrike")):
                mp["levels"]["hs"][MP_OUT[n]][ck] = float(mp0["levels"]["hs"][MP_OUT[n]][ck] + dd[ck][i])
        E.use_mp_table(mp)
        _, pool = engine_ref(E)
        return {ck: lg(nodes_of(pool[ck]))[:4] for ck in CK}
    for it in range(6):
        r = rates(d)
        err = max(float(np.abs(r[ck] - goal[ck]).max()) for ck in CK)
        log(f"  HS mean preservation (V1.4) iter {it}: max |logit gap| {err:.2e}")
        if err < 1e-9:
            break
        J = {ck: np.zeros((4, 4)) for ck in CK}
        for j in range(4):
            dp = {ck: d[ck] + 1e-5 * np.eye(4)[j] for ck in CK}
            rp = rates(dp)
            for ck in CK:
                J[ck][:, j] = (rp[ck] - r[ck]) / 1e-5
        d = {ck: d[ck] + np.linalg.solve(J[ck], goal[ck] - r[ck]) for ck in CK}
    E.use_mp_table(mp0)
    pv["kind"] = pv13
    shifts = {ck: dict(zip(("swing", "whiff", "foul", "cstrike"), d[ck].tolist())) for ck in CK}
    return newk, shifts, err


def mp_deltas_college(level_data):
    ct = fit("college_outcome_v14.json")["levels"][level_data]["count_table"]
    adj = cross_adjust(level_data)
    out = {}
    for ci, ck in enumerate(CK):
        d = {}
        src = "B_marg" if "B_marg" in ct[ck] else "B_avg"           # job 6: predictive rates when the fit set has them
        for n, t in TERM_OF.items():
            d[n] = logit(ct[ck][src][t]) + adj[n][ci] - logit(ct[ck]["shipped"][t])
        out[ck] = d
    return out


# ===================================================================================================== HS kinds / velocity
def hs_pitch_velo_v14(E):
    """V1.3's pitch_velo block with V1.4's numbers: kind (as fit) and velocity (the node coefficients through the stack
    at each count's class representative, as six-event multipliers vs the middle bin)"""
    H = fit("hs_outcome_v14.json")["table"]
    old = E.TABLES["count"]["levels"]["hs"]["pitch_velo"]
    pv = copy.deepcopy(old)
    co = H["coefficients"]
    rep = {"fastball": ["Fastball"], "breaking": ["Curveball", "Slider"], "offspeed": ["Change-Up"]}
    cls_i = {"fastball": 0, "breaking": 1, "offspeed": 2}
    for ck in CK:
        pv["kind"][ck] = {k: list(map(float, H["kind_multipliers"][ck][k])) for k in H["kind_multipliers"][ck]}
        for term, key in (("vrel", "velo_rel"), ("vabs", "velo_abs")):
            for cls, kinds in rep.items():
                rows = []
                for b in range(5):
                    acc = np.zeros(6)
                    for k in kinds:
                        r = H["p6_average_pitcher"][ck][k]
                        base6 = np.array([r["ball"], r["hbp"], r["called"], r["whiff"], r["foul"], r["inplay"]])
                        z = lg(nodes_of(base6 / base6.sum()))
                        dz = np.array([co[n][term][cls_i[cls] * 5 + b] for n in NODES])
                        acc += p6_of(ex(z + dz)) / p6_of(ex(z))
                    rows.append((acc / len(kinds)).tolist())
                pv[key][ck][cls] = rows
    pv["about"] = ("V1.4 core stage 1: kind = hs_outcome_v14 model C kind_multipliers (pitcher-controlled); velocity = "
                   "model C's vrel / vabs node coefficients through the stack at the class's average-pitcher rates. "
                   "Replaces V1.3's pitch_velo in the private engine copy only.")
    return pv


# ===================================================================================================== install
def _inputs_sha():
    import hashlib
    h = hashlib.sha256()
    for f in ("hs_outcome_v14.json", "college_outcome_v14.json", "cross_level_v14.json", "usage_by_count_v14.json"):
        h.update(open(fit_path(f), "rb").read())
    root = os.path.dirname(data_dir())
    h.update(open(os.path.join(root, "count_layer", "hs_sep_thru2025.json"), "rb").read())
    eng = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "engine.py")
    h.update(open(eng, "rb").read())
    h.update(open(os.path.abspath(__file__), "rb").read())
    return h.hexdigest()


DERIVED = "derived_v14core1.json"


def derived(E, log=print):
    """the HS kind block and mean-preservation shifts, solved once and cached under fits/v14/core/ (keyed by the sha256
    of every input, engine.py and this file included)"""
    sha = _inputs_sha()
    fs = fitset()
    path = os.path.join(data_dir(), "core", DERIVED) if fs == "base" else os.path.join(data_dir(), "core3", fs, "core",
                                                                                         DERIVED)
    if os.path.exists(path):
        d = json.load(open(path, encoding="utf-8"))
        if d.get("inputs_sha256") == sha:
            return d
    newk, shifts, err = hs_kind_and_mp(E, log)
    d = {"about": "V1.4 core stage 1 derived tables (v14/core/world.py); regenerated when any input changes",
         "inputs_sha256": sha, "hs_kind": newk, "hs_mp_shift": shifts, "hs_mp_solve_err": err}
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + f".{os.getpid()}.tmp"
    json.dump(d, open(tmp, "w", encoding="utf-8"), indent=1)
    os.replace(tmp, path)
    return d


def install(E):
    """swap the V1.4 tables into the private engine copy E. Returns provenance."""
    D = derived(E)
    mp = copy.deepcopy(E.TABLES["mp"])
    mp["version"] = "v14core1"
    prov = {"mp": {}, "hs_pitch_velo": "V1.4 model C (kind as residual on the engine; velocity through the stack)",
            "mlb": "V1.3 tables (no V1.4 refit)", "hs_mp_solve_err": D["hs_mp_solve_err"]}
    dl = {"hs": D["hs_mp_shift"]}
    for lv, dd in (("college_d1", "D1"), ("college_d2", "D2"), ("college_d3", "D3")):
        dl[lv] = mp_deltas_college(dd)
    for lv, Dl in dl.items():
        worst = 0.0
        for ck in CK:
            for n, o in MP_OUT.items():
                mp["levels"][lv][o][ck] = float(mp["levels"][lv][o][ck] + Dl[ck][n])
                worst = max(worst, abs(Dl[ck][n]))
        prov["mp"][lv] = {"max_abs_shift_logit": round(worst, 4)}
    pv = hs_pitch_velo_v14(E)
    pv["kind"] = D["hs_kind"]
    E.TABLES["count"]["levels"]["hs"]["pitch_velo"] = pv
    E.use_mp_table(mp)
    return prov


# ===================================================================================================== landed so far today
def landed():
    L = fit("hs_outcome_v14.json")["landed_so_far_engine"]
    if fitset() != "base" and "monotone_two_strike" not in L:
        raise RuntimeError("job 6: the landed-so-far slopes must come from the constrained fit (model C3)")
    gi = {g: i for i, g in enumerate(L["groups"])}
    return dict(k=L["k"], m=L["m_kind"], slope={n: {k: [L["slope"][n][k][g]["coef"] for g in L["groups"]]
                                                       for k in L["kinds"]} for n in L["nodes"]},
                group={ck: gi[g] for ck, g in L["group_of_count"].items()})


# ===================================================================================================== hitter's counts
HC_COUNTS = ("2-0", "3-0", "3-1")       # Drew's hitter's counts (rulings on stage 1, Dec 2)


def hc_strike():
    """HS, V1.4 model C at the average pitcher (pitcher-controlled): per kind, the strike rate (not a ball or HBP) pooled
    over Drew's hitter's counts with real HS pitches of that kind in each count as weights ('his normal strike rate with
    that pitch in these counts'); the same per count cell."""
    if "hc" in _CACHE:
        return _CACHE["hc"]
    t = hs_table_p6()
    H = fit("usage_by_count_v14.json")["levels"]["HS"]["all"]
    grp, cell = {}, {}
    for k in KINDS4:
        num = den = 0.0
        for ck in HC_COUNTS:
            w = H[ck]["n"] * H[ck]["kind_share"][k]
            num += w * (1 - t[ck][k]["ball"] - t[ck][k]["hbp"])
            den += w
        grp[k] = num / den
    for ck in HC_COUNTS:
        cell[ck] = {k: 1 - t[ck][k]["ball"] - t[ck][k]["hbp"] for k in KINDS4}
    _CACHE["hc"] = dict(group=grp, cell=cell)
    return _CACHE["hc"]


# ===================================================================================================== wild pitches
WP_BANDS = ("dirt (<= -1.0 ft below zone)", "very low (-1.0 to -0.5)", "low (-0.5 to bottom)", "zone lower half",
            "zone upper half", "above zone")
WP_KIND = {"FB": "FB", "SI": "FB", "FC": "FB", "SL": "SL", "CB": "CB", "CH": "CH"}
KAPPA = 0.5        # borrowed-shape shrinkage toward flat (the effects table's rule until a level can measure it)


def wp_model(level):
    """per kind: rates per pitch by height band (WP_BANDS order); catcher: (WP sd, PB sd, PB share); labels"""
    W = fit("wp_by_height_v14.json")
    M = W["MLB"]
    ev = M["events"]
    rate_mlb = (ev["WP"] + ev["PB"]) / M["pitches_with_runner_on"]
    pb_share_mlb = ev["PB"] / (ev["WP"] + ev["PB"])
    rk = {k: np.array([M["rates_by_height_kind"][b][k]["any"]["rate"] for b in WP_BANDS]) for k in ("FB", "CB", "SL", "CH")}
    n = {k: np.array([M["rates_by_height_kind"][b][k]["n"] for b in WP_BANDS], float) for k in ("FB", "CB", "SL", "CH")}
    re_ = M["random_effects"]
    mlb_cat = (re_["WP"]["catcher_sd_logit"], re_["PB"]["catcher_sd_logit"], pb_share_mlb)
    d = LEVEL_DATA[level]
    if d == "MLB":
        return dict(rates=rk, catcher=mlb_cat, label="MLB: height x kind and catcher measured (Retrosheet + Statcast)")
    college = W["college"]
    src = d if d in college else "D3"
    C = college[src]
    total = C["wp"]["rate_per_pitch"] + C["pb"]["rate_per_pitch"]
    cat = (C["wp"]["catcher_sd_log"], C["pb"]["catcher_sd_log"], C["pb"]["rate_per_pitch"] / total)
    out = {}
    for k in rk:
        lr = np.log(np.maximum(rk[k], 1e-6))
        mean_l = float((n[k] * lr).sum() / n[k].sum())
        shr = np.exp(mean_l + KAPPA * (lr - mean_l))
        avg = float((n[k] * shr).sum() / n[k].sum())
        out[k] = shr * (total / avg)
    if d == "HS":
        cat = (KAPPA * cat[0], KAPPA * cat[1], cat[2])
        lab = ("HS: height and catcher NOT identifiable; MLB height shape shrunk (kappa 0.5) at D3's measured total; "
               "D3's catcher spread shrunk by half (borrowed)")
    else:
        lab = f"{d}: total and catcher measured (starting catcher); height NOT identifiable: MLB shape shrunk (kappa 0.5)"
    return dict(rates=out, catcher=cat, label=lab, mlb_total=rate_mlb)


# ===================================================================================================== effects (prereg)
def prereg():
    """{(test, level): fit-season estimate (log-odds, or runs for L9), confirmed}"""
    out = {}
    for r in fit("prereg_results_v14.json")["results"]:
        if "effect" in r["fit"]:
            out[(r["test"], r["level"])] = (float(r["fit"]["effect"]), bool(r["confirmed"]))
    return out


# ===================================================================================================== usage, miss spread
USE_SRC = {"mlb": "MLB", "hs": "HS", "travel": "HS", "college": "A", "college_d1": "A", "college_d2": "A",
           "college_d3": "A"}
MISS_SRC = {"mlb": "MLB", "hs": "A", "travel": "A", "college": "A", "college_d1": "A", "college_d2": "A", "college_d3": "A"}


def usage_prior():
    """{level|count: (FB, breaking, CH) shares} for MLB, A, HS"""
    us = fit("usage_by_count_v14.json")
    out = {}
    for lv in ("MLB", "AAA", "A", "HS"):
        for ck, r in us["levels"][lv]["all"].items():
            ks = r["kind_share"]
            v = (ks["Fastball"], ks["Curveball"] + ks["Slider"], ks["Change-Up"])
            t = sum(v)
            out[f"{lv}|{ck}"] = tuple(x / t for x in v)
    return out


def usage_fb_share(lv, ck):
    ks = fit("usage_by_count_v14.json")["levels"][lv]["all"][ck]["kind_share"]
    return ks["Fastball"] / sum(ks[k] for k in KINDS4)


def usage_n(lv, ck):
    return fit("usage_by_count_v14.json")["levels"][lv]["all"][ck]["n"]


def miss_sd():
    ms = fit("miss_spread_inferred_v14.json")
    return {f'{c["level"]}|{c["kind"]}|{c["tier"]}': (c["sx_in"], c["sz_in"]) for c in ms["cells"]}


# ===================================================================================================== rare-pitch boost
def rare_boost(E, level):
    """job 5, Part B (Drew's ruling 1 on stage 2: a strike counts only when the pitcher lands it, at every count). The
    'rare pitch' boost is the count-specific strike credit a pitch kind gets in a count where hitters expect something
    else and real usage of that kind is low. Measured on the engine itself, in the reference world (engine_ref), per
    level:
      gap_k(c)   = logit S_k(c) - logit S_FB(c), S = strike chance (not a ball or HBP) of kind k at count c;
      g_k        = the kind's typical gap: the mean of gap_k(c) over counts, weighted by real pitches of kind k there
                   (so it is set where the kind is commonly thrown);
      boost_k(c) = max(0, gap_k(c) - g_k): only an EXCESS strike credit counts, never a deficit;
      rarity     = clip(1 - u_k(c) / u_k, 0, 1): u_k(c) the kind's real share at count c, u_k its overall share;
      shift_k(c) = -rarity x boost_k(c), logit, on the strike chance of that kind's in-zone calls.
    Real usage: MLB at MLB, Single-A for college (no pitch types there), HS at HS / travel. -> {ck: {kind: shift}}"""
    key = ("rare", level)
    if key in _CACHE:
        return _CACHE[key]
    import engine as v13
    ars = [v13.Pitch(name=k, kind=c, grade=3, command=3, conf=0.8) for k, c in REF_KINDS]
    E.resolve_speeds(ars)
    S = {}
    for ci, ck in enumerate(CK):
        b, k = ci // 3, ci % 3
        qs = [q for q in E.QUADS if q != "chase"]
        S[ck] = {}
        for kname, p in zip(KINDS4, ars):
            st = n = 0.0
            for same in (True, False):
                s = E.Situation(balls=b, strikes=k, outs=0, bases=(False, False, False), level=level, same_side=same)
                for q in qs:
                    o = E.outcome_probs(p, q, s, ars)
                    tot = sum(o.values())
                    st += 1.0 - (o["ball"] + o["wp_ball"] + o["hbp"]) / tot
                    n += 1.0
            S[ck][kname] = st / n
    src = USE_SRC[level]
    us = fit("usage_by_count_v14.json")["levels"][src]["all"]
    share = {ck: {kk: us[ck]["kind_share"][kk] / sum(us[ck]["kind_share"][x] for x in KINDS4) for kk in KINDS4}
             for ck in CK}
    npk = {ck: {kk: us[ck]["n"] * share[ck][kk] for kk in KINDS4} for ck in CK}
    out, detail = {}, {}
    for kk in KINDS4:
        gap = {ck: logit(S[ck][kk]) - logit(S[ck]["Fastball"]) for ck in CK}
        w = sum(npk[ck][kk] for ck in CK)
        g = sum(npk[ck][kk] * gap[ck] for ck in CK) / w
        ubar = w / sum(us[ck]["n"] for ck in CK)
        for ck in CK:
            boost = max(0.0, gap[ck] - g)
            rar = min(1.0, max(0.0, 1.0 - share[ck][kk] / ubar))
            out.setdefault(ck, {})[kk] = -rar * boost
            detail.setdefault(ck, {})[kk] = dict(strike=round(S[ck][kk], 4), gap=round(gap[ck], 4), typical=round(g, 4),
                                                 boost=round(boost, 4), usage=round(share[ck][kk], 4),
                                                 rarity=round(rar, 4), shift=round(-rar * boost, 4))
    _CACHE[key] = out
    _CACHE[("rare_detail", level)] = detail
    return out


# ===================================================================================================== job 6: uncertainty
CAL_LEVEL = {"hs": "HS", "travel": "HS", "mlb": "MLB", "college": "D1", "college_d1": "D1", "college_d2": "D2",
             "college_d3": "D3"}
SE_MISSING = 1.0        # logit SE of a cell with fewer than 2 fit pitches (a pitch never thrown in that count: unknown)
CAL_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "results", "calibration_v14.json")


def calibration():
    """the calibration layer estimated on 2024 with the le2023 fit (v14/calib.py): per level x node, the model-error
    variance tau2 (logit) and at most one monotone map (a, b): logit -> a + b logit. Empty with V14_NO_CAL=1 (the
    calibration run itself) or before the file exists."""
    if "cal" in _CACHE:
        return _CACHE["cal"]
    d = {}
    if os.path.exists(CAL_FILE) and not os.environ.get("V14_NO_CAL"):
        d = json.load(open(CAL_FILE, encoding="utf-8"))
    _CACHE["cal"] = d
    return d


def cal_map(level):
    """{node: (a, b)} for the level's maps (none: identity)"""
    L = calibration().get("levels", {}).get(CAL_LEVEL[level], {})
    return {n: tuple(v) for n, v in (L.get("map") or {}).items() if v is not None}


def cell_var(level):
    """[12, 4, 5] logit variance of each count x kind x node rate the engine uses: the fit's own SE squared (fit seasons,
    game-clustered; wide where the pitch is rare in that count) + the level's model-error variance tau2 (the extra
    spread of the 2024 calibration residuals beyond the SEs). College has no pitch kinds: its count x node SE is used
    for every kind, plus HS's tau2 for the kind part (borrowed, labelled in the calibration file)."""
    key = ("cellvar", level, fitset())
    if key in _CACHE:
        return _CACHE[key]
    lv = CAL_LEVEL[level]
    cal = calibration().get("levels", {})
    tau = cal.get(lv, {}).get("tau2", {})
    v = np.zeros((12, 4, 5))
    if lv == "HS":
        T = fit("hs_outcome_v14.json").get("cell_se_logit")
        get = (lambda ck, k, n: T[ck][KINDS4[k]][n]) if T else None
    elif lv == "MLB":
        T = fit("sc_cells_v14.json")["levels"]["MLB"]["cell_se_logit"]
        get = lambda ck, k, n: T[ck][KINDS4[k]][n]
    else:
        T = fit("college_outcome_v14.json")["levels"][lv].get("cell_se_logit")
        get = (lambda ck, k, n: T[ck]["all"][n]) if T else None
    kind_tau = cal.get("HS", {}).get("tau2", {}) if lv in ("D1", "D2", "D3") else {}
    for ci, ck in enumerate(CK):
        for k in range(4):
            for j, n in enumerate(NODES):
                se = get(ck, k, n) if get else None
                se = SE_MISSING if se is None else min(float(se), SE_MISSING)
                v[ci, k, j] = se * se + float(tau.get(n, 0.0)) + float(kind_tau.get(n, 0.0))
    _CACHE[key] = v
    return v


def kind_term(level):
    """[4 kinds, 5 nodes] logit shift: the kind term tried in job 6 (v14/calib.py kterm), fit on the fit set's own seasons
    (the engine at the real location mix vs what happened, pooled over counts). NOT USED by the engine (zeros unless
    V14_KTERM=1, a diagnostic): it is not a same-pitcher quantity, so it carries pitcher selection (a pitcher throws his
    good pitch more); with it MLB's call said off-speed beats the fastball at every count, against Part A's same-pitcher
    'what works', and MLB's hitter's-count fastball share fell from about real (3-1: 0.78 vs 0.78) to 0.53. See
    REPORT_stage3."""
    lv = CAL_LEVEL[level]
    if not os.environ.get("V14_KTERM") or lv not in ("HS", "MLB"):
        return np.zeros((4, 5))
    try:
        d = fit("kind_term_v14.json")
    except FileNotFoundError:
        return np.zeros((4, 5))
    return np.array(d["levels"][lv]["shift"], float)
