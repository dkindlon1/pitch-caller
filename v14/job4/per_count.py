"""Job 4: chase ratios by single count inside the two_strikes group (and behind), Single-A and MLB, called-zone bands."""
import json, os
import numpy as np, pandas as pd
from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, pool_map
from v14.bundle import build as B

def load(level):
    cols = ["season", "game_date", "pitch_type", "description", "events", "des", "stand", "p_throws", "balls", "strikes",
            "plate_x", "plate_z", "sz_top", "sz_bot"]
    d = pd.concat([pd.read_parquet(os.path.join(CACHE, f"sc_{level}_{s}.parquet"), columns=cols) for s in B.PRO_SEASONS], ignore_index=True)
    check_rows(d["game_date"], level, kind="date")
    desc = d["description"].astype(str); evs = d["events"].fillna("").astype(str).str.lower(); dess = d["des"].fillna("").astype(str).str.lower()
    bunt = desc.str.contains("bunt") | ((desc == "hit_into_play") & (evs.str.contains("bunt") | dess.str.contains("bunt")))
    d["y"] = desc.map(B.SC_OUT); d = d[d["y"].notna() & ~bunt].copy(); d["y"] = d["y"].astype(int)
    d = d[d["balls"].isin([0,1,2,3]) & d["strikes"].isin([0,1,2]) & d["pitch_type"].notna()].copy()
    d["cnt"] = d["balls"].astype(int).astype(str) + "-" + d["strikes"].astype(int).astype(str)
    d["cg"] = d["cnt"].map(B.COUNT_GROUPS); d["hs_kind"] = d["pitch_type"].map(B.SC_HS).fillna("other")
    d = d[d["plate_x"].notna() & d["plate_z"].notna() & d["sz_top"].notna() & d["sz_bot"].notna() & d["stand"].isin(["L","R"])].copy()
    x, z = d["plate_x"].to_numpy(float), d["plate_z"].to_numpy(float)
    d["xa"] = np.where(d["stand"].to_numpy() == "R", x, -x)
    E = B.called_edges(d); key = d["season"].astype(int).astype(str) + "|" + d["stand"]
    ei, ea, et, eb = (key.map({k: v[n] for k, v in E.items()}).to_numpy(float) for n in ("in","away","top","bottom"))
    lo, hi = d["sz_bot"].to_numpy(float) - eb, d["sz_top"].to_numpy(float) + et
    xa = d["xa"].to_numpy(); inx = (xa >= -ei) & (xa <= ea); inz = (z >= lo) & (z <= hi)
    d["band"] = np.select([inx & (z < lo), inx & (z > hi) & (z <= hi + 1), inz & (xa > ea) & (xa <= ea + 1)], ["chase_down","chase_up","chase_away"], "")
    d["zone"] = inx & inz
    return d

def task(level):
    d = load(level); out = {}
    for kn in B.KINDS[:4]:
        dk = d[d["hs_kind"] == kn]
        for c in ["0-2","1-2","2-2","3-2","1-0","2-0","2-1","3-0","3-1","0-0","0-1","1-1","two_strikes"]:
            a = dk[dk["cg"] == c] if c == "two_strikes" else dk[dk["cnt"] == c]
            ra = np.bincount(a["y"], minlength=6) / len(a)
            for it in B.INTENTS:
                bb = a[a["band"] == it]; rb = np.bincount(bb["y"], minlength=6) / max(len(bb), 1)
                out[f"{kn}|{it}|{c}"] = dict(n=int(len(bb)), n_all=int(len(a)), all=ra.tolist(), band=rb.tolist(),
                                            ratio=(rb / np.where(ra > 0, ra, np.nan)).tolist(),
                                            zone_share=float(a["zone"].mean()), elsewhere_share=float(((a["band"] == "") & ~a["zone"]).mean()))
    return level, out

if __name__ == "__main__":
    R = dict(pool_map(task, ["A", "MLB"], workers=2))
    os.makedirs(os.path.join(DATA, "fits", "v14", "job4"), exist_ok=True)
    json.dump(R, open(os.path.join(DATA, "fits", "v14", "job4", "per_count.json"), "w"), indent=1)
    for kn, it in (("Curveball","chase_down"),("Slider","chase_down"),("Change-Up","chase_down"),("Fastball","chase_up"),("Change-Up","chase_away"),("Fastball","chase_away")):
        print(kn, it)
        for c in ["two_strikes","0-2","1-2","2-2","3-2"]:
            row = "  " + c.ljust(11)
            for L in ("A","MLB"):
                v = R[L][f"{kn}|{it}|{c}"]
                row += f" | {L}: n {v['n']:6d} ball {v['band'][0]:.3f}/{v['all'][0]:.3f}={v['ratio'][0]:.2f} whiff x{v['ratio'][3]:.2f} inplay x{v['ratio'][5]:.2f} zone {v['zone_share']:.2f}"
            print(row)
