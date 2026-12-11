"""V1.4 job 10p (round 7, job TODAY), prompt section 1: add settings.today_scale = 2 to the bundle (contract revision 26).

    python -m v14.job10p.today_scale     # writes app/engine_v14_bundle.json (one settings key added, hash recomputed) and
                                         # v14/job10p/today_scale.json (the checks); nothing else

Drew, Dec 11, step B, ruling 1: "Today's results: 2x the measured size, at every count, since today's results feed every
pitch's value." The measured size `pieces.p2_ball` stays as fitted; the engine uses `settings.today_scale * p2_ball`.
today_scale is a coaching number (Drew's pick), next to close_runs and today_pseudo; no data is read.

Checks (it stops on any): the input bundle is START's (file sha256 c58e9454..., own hash 505f1228...) with no today_scale;
START's text round-trips byte for byte through the dump below (the way v14/bundle/build.py, setups.py and
v14/job10n/pooled.py write it: sorted keys, indent 1, a final newline); every other field is left byte for byte as it is
(the new text with today_scale taken out and START's hash put back is START's text exactly); the hash is
v14/bundle/build.py bundle_hash.
"""
import hashlib
import json
import os

from v14.bundle.build import APP_COPY, bundle_hash

START_HASH = "505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a"
START_FILE_SHA = "c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717"
TODAY_SCALE = 2
REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "today_scale.json")


def dump(b):
    return json.dumps(b, sort_keys=True, indent=1, allow_nan=False) + "\n"


def main():
    raw = open(APP_COPY, "rb").read()
    assert hashlib.sha256(raw).hexdigest() == START_FILE_SHA, "the bundle file is not START's (already changed?)"
    text = raw.decode("utf-8")
    b = json.loads(text)
    assert b["hash"] == START_HASH == bundle_hash(b) and "today_scale" not in b["settings"], "not START's bundle"
    assert dump(b) == text, "START's bundle does not round-trip byte for byte"
    nb = json.loads(text)
    nb.pop("hash")
    nb["settings"]["today_scale"] = TODAY_SCALE
    nb["hash"] = bundle_hash(nb)
    out = dump(nb)
    chk = json.loads(out)
    chk["settings"].pop("today_scale")
    chk["hash"] = START_HASH
    assert dump(chk) == text, "another field changed"
    assert nb["pieces"]["p2_ball"] == b["pieces"]["p2_ball"], "p2_ball changed"
    with open(APP_COPY, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    rep = dict(start_hash=START_HASH, start_file_sha256=START_FILE_SHA, hash=nb["hash"],
               file_sha256=hashlib.sha256(out.encode("utf-8")).hexdigest(), today_scale=TODAY_SCALE,
               p2_ball=nb["pieces"]["p2_ball"], size_used=TODAY_SCALE * nb["pieces"]["p2_ball"],
               settings=nb["settings"], other_fields_byte_for_byte=True)
    with open(REPORT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(rep, f, indent=1)
        f.write("\n")
    print(f"settings.today_scale = {TODAY_SCALE}; p2_ball {nb['pieces']['p2_ball']!r} (unchanged); size used {rep['size_used']!r}")
    print(f"bundle hash {START_HASH} -> {nb['hash']}; file sha256 {rep['file_sha256']}")
    print(f"-> {APP_COPY}, {REPORT}")


if __name__ == "__main__":
    main()
