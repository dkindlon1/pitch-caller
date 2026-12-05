"""V1.4 job 1 reference: the V1.3 final HS table, built unchanged in a read-only export of feat/hitter-v13-final.

    python -m v14.job1.v13ref      # git archive feat/hitter-v13-final -> a temp dir; build its HS P6 there with the
                                   # same call V1.3's final test used; -> $PITCHIQ_DATA/fits/v14/job1/v13_hs_P6.npy

P6[count, outs, bases, side, late, 6] = ball, HBP, called strike, swing and miss, foul, in play. It does not know pitch
type, pitcher or hitter. Nothing in the exported tree is edited.
"""
import os
import subprocess
import sys
import tempfile

from hitter_data.v14_common import DATA

REF = "feat/hitter-v13-final"
OUT = os.path.join(DATA, "fits", "v14", "job1")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

BUILD = r"""
import sys, numpy as np
sys.path.insert(0, '.')
from hitter_data.fit_count_hs import AliasAssumption
from hitter_data.harness_adapters import PRIMARY_ASSUMPTION
from hitter_data.score_core import SitAdapter
ad = SitAdapter('college_d1', assumption=AliasAssumption(PRIMARY_ASSUMPTION), engine_dir='.')
t = ad.tables('HS')
print('engine level', ad.engine_level('HS'), 'tables', ad.e.TABLE_VERSIONS, 'P6', t.P6.shape)
np.save(sys.argv[1], t.P6)
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    sha = subprocess.run(["git", "rev-parse", REF], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    d = tempfile.mkdtemp(prefix="v13final_")
    tar = subprocess.run(["git", "archive", REF], cwd=ROOT, capture_output=True, check=True).stdout
    subprocess.run(["tar", "-x", "-C", d], input=tar, check=True)
    env = dict(os.environ, PYTHONUTF8="1")
    for k in ("PITCH_ZONE_TABLE", "PITCH_COUNT_TABLE", "PITCH_RUN_TABLE", "PITCH_MP_TABLE"):
        env.pop(k, None)
    out = os.path.join(OUT, "v13_hs_P6.npy")
    subprocess.run([sys.executable, "-c", BUILD, out], cwd=d, env=env, check=True)
    print(f"V1.3 reference from {REF} @ {sha} -> {out}")


if __name__ == "__main__":
    main()
