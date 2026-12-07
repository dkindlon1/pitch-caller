"""V1.4 job 8: setups_measured.json and the tables for REPORT_job8.md, from main.json and the re-draws.
    python -m v14.job8.run report
"""
import glob
import json
import os

import numpy as np

from v14.job8 import run as R

OUTN = ("balls", "HBPs", "called strikes", "whiffs", "fouls", "balls in play")


def typical_pp(beta, p):
    """job 1's typical_pp with dx = 1 (every term is a 0/1 flag)"""
    p = np.clip(p, 1e-9, 1 - 1e-9)
    s = 1 / (1 + np.exp(-(np.log(p / (1 - p)) + beta)))
    return 100 * (s / (s + 1 - p) - p)


def load_boot(nb, J):
    files = sorted(glob.glob(os.path.join(R.BOOT_DIR, "chunk_*.npz")))
    if not files:
        return None
    Z = [np.load(f) for f in files]
    draws = np.concatenate([z["draws"] for z in Z])
    order = np.argsort(draws)
    return dict(draws=draws[order], B=np.concatenate([z["B"] for z in Z])[order],
                L=np.concatenate([z["L"] for z in Z])[order], D=np.concatenate([z["D"] for z in Z])[order],
                info=np.concatenate([z["info"] for z in Z])[order])


def pct(a, q):
    a = np.asarray(a, float)
    a = a[~np.isnan(a)]
    return float(np.percentile(a, q)) if len(a) else float("nan")


def flag_q(sw, rd):
    """Dec 6: a term is flagged when either end of its 50-re-draw range is more than a quarter of the sandwich range's
    width away from the same end of the sandwich range"""
    if sw is None or rd is None or any(v is None or np.isnan(v) for v in list(sw) + list(rd)):
        return None
    w = sw[1] - sw[0]
    return bool(max(abs(rd[0] - sw[0]), abs(rd[1] - sw[1])) > 0.25 * w)


def build():
    T = json.load(open(os.path.join(R.OUT, "terms.json")))
    M = json.load(open(os.path.join(R.OUT, "main.json")))
    J = len(T)
    mask = R.out_mask(J)
    B = np.array(M["joint"]["B"])
    Bq = np.array(M["conf"]["B"])
    cnt, cntq = np.array(M["count"]), np.array(M["conf"]["count"])
    rate = np.array(M["rate"])
    L = np.array(M["inplay"], float)
    fac = np.array(M["factor"])
    SW = json.load(open(os.path.join(R.OUT, "sandwich.json")))
    VAL = json.load(open(os.path.join(R.OUT, "value.json")))
    seB = np.array(SW["se_B"], float)
    seL = np.array(SW["se_inplay"], float)
    z = SW["z"]
    bt = load_boot(int(mask.sum()), J)
    if bt is not None:
        Bb = np.zeros((len(bt["B"]),) + mask.shape)
        Bb[:, mask] = bt["B"]
    alone_B = {}
    for s, a in M["alone"].items():
        for i, c in enumerate(a["cols"]):
            if c < J:
                alone_B[c] = np.array(a["B"][i])
    hs = M["hs"]
    hs_term = {}
    for j, t in enumerate(T):
        if t["setup"] in (3, 4, 5, 9) and t["role"] == "base":
            hs_term[j] = t["setup"]
    out = []
    for j, t in enumerate(T):
        b = B[j]
        so = list(R.SHIFT_OUTS)
        mo = so[int(np.argmax(np.abs(b[so])))] if cnt[j] else None
        f = fac[j]
        e = dict(name=t["name"], part=t["part"], setup=t["setup"], role=t["role"], setup_pitch=t["setup_pitch"],
                 payoff=t["payoff"], tags=t["tags"], side=t["side"], count=t["count"],
                 aim_area=t["setup_region"], payoff_region=t["payoff_region"], landing_area=t.get("landing"),
                 pitches=int(cnt[j]), pitches_2024_25=int(cntq[j]), aimed_factor=f,
                 typical_rate={R.OUTC[o]: rate[j, o] for o in range(6)},
                 landed_logodds={R.OUTC[o]: b[o] for o in so}, aimed_logodds={R.OUTC[o]: f * b[o] for o in so},
                 landed_pp={R.OUTC[o]: float(typical_pp(b[o], rate[j, o])) for o in so},
                 inplay_runs_per100_landed=(None if np.isnan(L[j]) else 100 * L[j]),
                 inplay_runs_per100_aimed=(None if np.isnan(L[j]) else 100 * f * L[j]),
                 main_outcome=(R.OUTC[mo] if mo is not None else None))
        e["aimed_pp"] = {k: f * v for k, v in e["landed_pp"].items()}
        e["at_bound"] = [R.OUTC[o] for o in so if abs(b[o]) >= 5 - 1e-6]   # sandwich SE not meaningful there
        if cnt[j] and not np.isnan(seB[j, so]).all():
            lo, hi = b - z * seB[j], b + z * seB[j]
            e["se_logodds"] = {R.OUTC[o]: float(seB[j, o]) for o in so}
            e["range90_logodds_aimed"] = {R.OUTC[o]: [f * lo[o], f * hi[o]] for o in so}
            e["range90_pp_aimed"] = {R.OUTC[o]: [f * float(typical_pp(lo[o], rate[j, o])),
                                               f * float(typical_pp(hi[o], rate[j, o]))] for o in so}
            e["range90_inplay_aimed"] = (None if np.isnan(L[j]) or np.isnan(seL[j]) else
                                         [100 * f * (L[j] - z * seL[j]), 100 * f * (L[j] + z * seL[j])])
        if bt is not None and cnt[j]:
            e["redraw50_pp_aimed"] = {R.OUTC[o]: [f * float(typical_pp(pct(Bb[:, j, o], 5), rate[j, o])),
                                                f * float(typical_pp(pct(Bb[:, j, o], 95), rate[j, o]))] for o in so}
            lb = bt["L"][:, j]
            e["redraw50_inplay_aimed"] = (None if np.isnan(lb).all() else [100 * f * pct(lb, 5), 100 * f * pct(lb, 95)])
            if mo is not None:
                e["flag_main"] = (None if R.OUTC[mo] in e["at_bound"] else
                                  flag_q(e.get("range90_pp_aimed", {}).get(R.OUTC[mo]),
                                         e["redraw50_pp_aimed"][R.OUTC[mo]]))
                e["flag_inplay"] = flag_q(e.get("range90_inplay_aimed"), e["redraw50_inplay_aimed"])
        if mo is not None:
            bq = Bq[j, mo]
            e["held_up"] = (None if cntq[j] == 0 else bool(np.sign(bq) == np.sign(b[mo]) and abs(bq) >= 0.5 * abs(b[mo])))
            e["logodds_2024_25_main"] = float(bq) if cntq[j] else None
            if j in alone_B:
                a = float(alone_B[j][mo])
                e["alone_logodds_main"] = a
                e["joint_logodds_main"] = float(b[mo])
                e["shrink"] = ("flipped" if np.sign(a) != np.sign(b[mo]) and a != 0 and b[mo] != 0 else
                               (None if a == 0 else (a - b[mo]) / a))
            if j in hs_term:
                s = str(hs_term[j])
                h1, h2 = hs["1"]["beta"][s][mo], hs["2"]["beta"][s][mo]
                r1, r2 = hs["1"]["rate"][s][mo], hs["2"]["rate"][s][mo]
                e["hs"] = dict(split1_2022=h1, split2_2023=h2, size=(h1 + h2) / 2, n=[hs["1"]["n"][s], hs["2"]["n"][s]],
                               pp=float(typical_pp((h1 + h2) / 2, (r1 + r2) / 2)))
        # run value per 100 payoff pitches (aimed), runs allowed, negative = good for the pitcher (Dec 7 ruling)
        vt = VAL["terms"][str(j)]
        if vt.get("value_pro") is not None:
            use_hs = ("hs" in e and "value_hs" in vt and mo is not None
                      and abs(e["hs"]["size"]) < abs(e["landed_logodds"][R.OUTC[mo]]))
            val, se = (vt["value_hs"], vt["se_hs"]) if use_hs else (vt["value_pro"], vt["se_pro"])
            e["value_runs_per100_aimed"] = val
            e["value_source"] = "HS" if use_hs else "pro"
            e["value_se"] = se
            e["range90_value"] = [val - z * se, val + z * se]
            e["value_pro_runs_per100_aimed"] = vt["value_pro"]
            if "value_hs" in vt:
                e["value_hs_runs_per100_aimed"] = vt["value_hs"]
        out.append(e)
    # doors
    doors = []
    keys = list(M["doors"].keys())
    for i, key in enumerate(keys):
        d, dq = M["doors"][key], M["doors_conf"][key]
        dl = np.array(d["dlogit"])
        so = list(R.SHIFT_OUTS)
        mo = so[int(np.argmax(np.abs(dl[so])))]
        f = M["door_factor"][key]
        e = dict(name=key.replace("|", ", ") + " side", door=key.split("|")[0], side=key.split("|")[1],
                 pitches_target=d["n_t"], pitches_middle=d["n_m"], aimed_factor=f,
                 rate_target={R.OUTC[o]: d["rate_t"][o] for o in range(6)},
                 rate_middle={R.OUTC[o]: d["rate_m"][o] for o in range(6)},
                 landed_logodds={R.OUTC[o]: dl[o] for o in range(6)},
                 landed_pp={R.OUTC[o]: d["dpp"][o] for o in range(6)},
                 aimed_pp={R.OUTC[o]: f * d["dpp"][o] for o in range(6)},
                 inplay_runs_per100_landed=100 * d["dinplay"], inplay_runs_per100_aimed=100 * f * d["dinplay"],
                 main_outcome=R.OUTC[mo])
        dql = np.array(dq["dlogit"])
        e["logodds_2024_25_main"] = float(dql[mo])
        e["held_up"] = bool(np.sign(dql[mo]) == np.sign(dl[mo]) and abs(dql[mo]) >= 0.5 * abs(dl[mo]))
        sd = SW["doors"][key]
        e["se_pp"] = {R.OUTC[o]: sd["se_dpp"][o] for o in range(6)}
        e["range90_pp_aimed"] = {R.OUTC[o]: [f * (d["dpp"][o] - z * sd["se_dpp"][o]),
                                           f * (d["dpp"][o] + z * sd["se_dpp"][o])] for o in range(6)}
        e["range90_inplay_aimed"] = [100 * f * (d["dinplay"] - z * sd["se_dinplay"]),
                                     100 * f * (d["dinplay"] + z * sd["se_dinplay"])]
        if bt is not None:
            D = bt["D"][:, i * 13:(i + 1) * 13]
            e["redraw50_pp_aimed"] = {R.OUTC[o]: [f * pct(D[:, 6 + o], 5), f * pct(D[:, 6 + o], 95)] for o in range(6)}
            e["redraw50_inplay_aimed"] = [100 * f * pct(D[:, 12], 5), 100 * f * pct(D[:, 12], 95)]
            e["flag_main"] = flag_q(e["range90_pp_aimed"][R.OUTC[mo]], e["redraw50_pp_aimed"][R.OUTC[mo]])
            e["flag_inplay"] = flag_q(e["range90_inplay_aimed"], e["redraw50_inplay_aimed"])
        vd = VAL["doors"][key]
        e["value_runs_per100_aimed"] = vd["value"]
        e["value_source"] = "pro"
        e["value_se"] = vd["se"]
        e["range90_value"] = [vd["value"] - z * vd["se"], vd["value"] + z * vd["se"]]
        doors.append(e)
    meta = dict(ranges="90% range = estimate +- 1.645 game-clustered sandwich SE (Dec 6 ruling); redraw50_* = 5th-95th "
                       "percentiles of 50 real game re-draws (seed 14), a check", sandwich_checks=dict(
                    terms=SW["check"], inplay=SW["check_inplay"], doors=SW["check_doors"]), boot_draws=(0 if bt is None else int(len(bt["draws"]))),
                boot_not_converged=(0 if bt is None else int((bt["info"][:, 1] == 0).sum())),
                joint_fit=M["joint"]["info"], confirm_fit=M["conf"]["info"], aim=M["aim"],
                inplay_missing_dre=M["inplay_missing_dre"],
                value=dict(about="runs allowed per 100 payoff pitches (aimed); negative = good for the pitcher. "
                                 "100 f [sum over six outcomes of dp(o) vbar(o) + p_inplay dL]; v(o, c) from the bundle's "
                                 "runs.D (group any) over outs x bases weighted by HS 2022-23 pitches; in play from "
                                 "runs.Dinplay; vbar = v over the term's own count mix",
                           v_by_count={f"{c // 3}-{c % 3}": dict(zip(R.OUTC, VAL["v"][c])) for c in range(12)},
                           **VAL["meta"], hs_checks=VAL["hs_checks"]),
                hs_fit={k: dict(info=v["info"], pid_unknown_share=v["pid_unknown_share"]) for k, v in hs.items()},
                pieces=dict(x2_ball=B[J, R.BALL], x4_whiff=B[J + 1, R.WHIFF]))
    return out, doors, meta


def main():
    out, doors, meta = build()
    prep = {p: json.load(open(os.path.join(R.OUT, f"prep_{p}.json"))) for p in ("fit", "conf")}
    base = {p: json.load(open(os.path.join(R.OUT, f"base_{p}.json"))) for p in ("fit", "conf")}
    doc = dict(about="V1.4 job 8: measured setups (Part A), profiles (Part B) and door comparisons. Not wired into the "
                     "bundle or the engine. Log-odds shifts on the step-3 base; aimed = landed x aimed_factor.",
               meta=meta, base={p: base[p] for p in base},
               drops={p: prep[p]["drops"] for p in prep}, terms=out, doors=doors)
    os.makedirs(R.REPO_OUT, exist_ok=True)

    def rnd(x):
        if isinstance(x, float):
            return round(x, 6)
        if isinstance(x, dict):
            return {k: rnd(v) for k, v in x.items()}
        if isinstance(x, list):
            return [rnd(v) for v in x]
        return x
    json.dump(rnd(doc), open(os.path.join(R.REPO_OUT, "setups_measured.json"), "w"), indent=1)
    json.dump(rnd(dict(prep=prep)), open(os.path.join(R.OUT, "prep_both.json"), "w"), indent=1, default=float)
    print("setups_measured.json written:", len(out), "terms,", len(doors), "door rows")


if __name__ == "__main__":
    main()
