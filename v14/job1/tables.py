"""V1.4 job 1: calibration tables (markdown) from results.json.   python -m v14.job1.tables > out.md"""
import json
import os

from .run import OUT, OUTC


def main():
    r = json.load(open(os.path.join(OUT, "results.json")))
    for s in ("1", "2"):
        fs, ss = r["base"][s]["fit"], r["base"][s]["scored"]
        cal = dict(r["ref"][s]["calibration"])
        if r["c_all"]:
            cal["C-all (chosen on the scored seasons, not a clean test)"] = r["c_all"][s]["calibration"]
        models = list(cal)
        print(f"\n#### Split {s} (fit {fs}, scored {ss}). Each cell: pitches / mean chance said / how often it happened\n")
        for o in OUTC:
            bins = []
            for m in models:
                for row in cal[m][o]:
                    if row[0] not in bins:
                        bins.append(row[0])
            bins.sort(key=lambda b: int(b[:-1]))
            print(f"**{o}**\n")
            print("| said about | " + " | ".join(models) + " |")
            print("|---|" + "---|" * len(models))
            for b in bins:
                cells = []
                for m in models:
                    row = next((x for x in cal[m][o] if x[0] == b), None)
                    cells.append(f"{row[1]:,} / {100 * row[2]:.1f}% / {100 * row[3]:.1f}%" if row else "")
                print(f"| {b} | " + " | ".join(cells) + " |")
            print()


if __name__ == "__main__":
    main()
