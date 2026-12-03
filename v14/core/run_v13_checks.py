"""Run V1.3's graded read-through (readthrough/scenarios.py --suite v12) or its standing hard checks
(readthrough/hard_checks_v13.py) on V1.4, unchanged: the scenarios module is loaded, its call_dist pointed at call_v14
in memory, then the original script runs. Neither readthrough file is edited.

usage: python v14/core/run_v13_checks.py rows --out PATH
       python v14/core/run_v13_checks.py hard --out PATH"""
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "readthrough"), ROOT]
os.chdir(ROOT)

what = sys.argv[1]
out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else None
sys.argv = [sys.argv[0], "--suite", "v12"]
import scenarios as R  # noqa: E402
from v14.core.adapter import patch_scenarios  # noqa: E402

patch_scenarios(R)
if what == "rows":
    sys.argv = ["scenarios.py", "--suite", "v12"] + (["--out", out] if out else [])
    R.main()
elif what == "hard":
    sys.argv = ["hard_checks_v13.py"] + (["--out", out] if out else [])
    runpy.run_path(os.path.join(ROOT, "readthrough", "hard_checks_v13.py"), run_name="__main__")
else:
    raise SystemExit("rows | hard")
