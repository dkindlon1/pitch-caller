"""V1.4 post-hoc check (NOT pre-registered): "steal strike one with a breaking ball" at 0-0 alone.
Same method as the pre-registered S4 test (hitter_data/v14_prereg.t_S4 + fit_effect): strike (= not a ball) ~
breaking (CB/SL vs FB) + batter side + pitcher random intercept, game-clustered SE; fit <= 2024, check 2025.
Only the count filter changes: 0-0 instead of 0-0 / 2-0 / 2-1 / 3-1. 2026 is never read (guard_2026 inside the loaders).

    PITCHIQ_DATA=C:/dev/pitchiq-data-final python -m v14.spike.s4_00   ->  v14/spike/s4_00_result.json
Decision rule (Drew): 2025 CI excludes 0 on the negative side -> Group 3; otherwise stays Group 2.
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT)

from hitter_data import v14_common as C  # noqa: E402
from hitter_data import v14_prereg as R  # noqa: E402

LEVELS = ("MLB", "AAA", "A", "HS")


def t_S4_00(df, level):
    x, spec = R.t_S4(df, level)
    return x[x["ci"] == 0].copy(), spec


def run(level):
    df = R.frame(level)
    x, spec = t_S4_00(df, level)
    row = dict(level=level, count="0-0")
    for part, m in (("fit", x["season"] <= 2024), ("confirm", x["season"] == 2025)):
        xs = x[m]
        ev = int(xs["strike"].sum())
        b, se, n, e = R.fit_effect(xs, spec["outcome"], spec["ind"], spec["cell"], spec["n_cells"], spec["controls"])
        fb = xs[xs["breaking"] == 0]["strike"].mean()
        br = xs[xs["breaking"] == 1]["strike"].mean()
        row[part] = dict(effect=b, se=se, lo=b - 1.96 * se, hi=b + 1.96 * se, p=R.pval(b, se), n=n, events=ev,
                         raw_strike_fb=float(fb), raw_strike_breaking=float(br), n_breaking=int(xs["breaking"].sum()))
    c = row["confirm"]
    row["clearly_negative_2025"] = bool(c["hi"] < 0)
    row["group"] = 3 if row["clearly_negative_2025"] else 2
    C.log(f"S4@0-0 {level}: fit {row['fit']['effect']:+.3f} ({row['fit']['se']:.3f})  "
          f"2025 {c['effect']:+.3f} [{c['lo']:+.3f}, {c['hi']:+.3f}]")
    return row


def main():
    rows = C.pool_map(run, list(LEVELS), workers=len(LEVELS))
    any_neg = [r["level"] for r in rows if r["clearly_negative_2025"]]
    out = dict(about="POST-HOC, NOT PRE-REGISTERED: S4 method at 0-0 only (breaking CB/SL vs FB, strike = not a ball, "
                     "pitcher random intercept + batter side, game-clustered SE). Fit <= 2024, check 2025.",
               rule="2025 CI excludes 0 on the negative side -> Group 3, else Group 2 (Drew)",
               clearly_negative_levels=any_neg, results=rows)
    path = os.path.join(os.path.dirname(__file__), "s4_00_result.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
