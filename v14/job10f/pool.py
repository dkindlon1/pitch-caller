"""V1.4 job 10f: run the tag-pair pooling (v14/bundle/tagpool.py) on the real file and write its summaries.

    python -m v14.job10f.pool
    -> $PITCHIQ_DATA/fits/v14/job10f/pool.json (all of `info`) and v14/job10f/pool_summary.json (the spread table, and per
       number the smallest, middle and largest B and how many terms ended at 0)
Reads only v14/job8/setups_measured.json. No pitch data.
"""
import json
import os

import numpy as np

from hitter_data.v14_common import DATA, ROOT
from v14.bundle.tagpool import NUMBERS, pool_terms

MEASURED = os.path.join(ROOT, "v14", "job8", "setups_measured.json")
J = os.path.join(DATA, "fits", "v14", "job10f")
POOL_JSON = os.path.join(J, "pool.json")
SUMMARY = os.path.join(ROOT, "v14", "job10f", "pool_summary.json")


def summarize(info):
    rows = []
    for q in NUMBERS:
        nb = info["numbers"][q]
        Bs = [t["B"][q] for t in info["terms"].values() if t["B"][q] is not None]
        left = [t for t in info["terms"].values() if q in t["left_out"]]
        zero_B = sum(1 for b in Bs if b == 0)
        rows.append(dict(number=q, terms_in_U=nb["terms_in_U"], N=nb["N"], seen=nb["seen"], noise=nb["noise"],
                         seen_minus_noise=nb["seen_minus_noise"], T=nb["T"], max_needed=nb["max_needed"],
                         B_smallest=min(Bs) if Bs else None, B_middle=float(np.median(Bs)) if Bs else None,
                         B_largest=max(Bs) if Bs else None,
                         pulled_to_zero_B0=zero_B, left_out=len(left),
                         left_out_why=sorted({t["left_out"][q] for t in left})))
    return dict(n_tag_pairs=info["n_tag_pairs"], n_with_pitches=info["n_with_pitches"], spreads=rows,
                note="B_middle is the median B over the terms in U_q. pulled_to_zero_B0: terms in U_q with B = 0 (only when "
                     "T = 0). left_out: terms whose number q was left out of U_q (shifts at the +-5 wall: pooled to 0; "
                     "no in-play estimate: stays None, i.e. 0 in the bundle).")


def main():
    d = json.load(open(MEASURED, encoding="utf-8"))
    pooled, info = pool_terms(d["terms"])
    os.makedirs(J, exist_ok=True)
    with open(POOL_JSON, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(dict(info=info, pooled={str(j): v for j, v in pooled.items()}), fh, indent=1, allow_nan=False)
        fh.write("\n")
    s = summarize(info)
    with open(SUMMARY, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(s, fh, indent=1, allow_nan=False)
        fh.write("\n")
    print(f"tag pairs {s['n_tag_pairs']}, with pitches {s['n_with_pitches']}")
    print(f"{'number':12s} {'in U':>5s} {'N':>11s} {'seen':>12s} {'noise':>12s} {'seen-noise':>12s} {'T':>12s} "
          f"{'B min':>8s} {'B mid':>8s} {'B max':>8s} {'B=0':>4s} {'left out':>8s}")
    for r in s["spreads"]:
        print(f"{r['number']:12s} {r['terms_in_U']:5d} {r['N']:11.0f} {r['seen']:12.6g} {r['noise']:12.6g} "
              f"{r['seen_minus_noise']:12.6g} {r['T']:12.6g} {r['B_smallest']:8.4f} {r['B_middle']:8.4f} "
              f"{r['B_largest']:8.4f} {r['pulled_to_zero_B0']:4d} {r['left_out']:8d}")
    print(f"-> {POOL_JSON}\n-> {SUMMARY}")


if __name__ == "__main__":
    main()
