"""Report T2 (today's sizes): the three bundle variants. Nothing in app/ changes.

    python -m v14.today2.variants    # writes $PITCHIQ_DATA/fits/v14/today2/bundle_{measured,2x,one}.json and
                                     # v14/today2/variants.json; nothing else

Each variant is START's bundle with pieces.p2_ball set to the size and the hash recomputed (v14/bundle/build.py
bundle_hash), written as v14/job10n/pooled.py writes the bundle (sorted keys, indent 1, a final newline). Checks (it stops
on any; v14/today2/PASS_RULES.md check 1): the input is START's bundle file and round-trips byte for byte; the measured
variant is byte for byte START's file; each variant equals START's bundle in every other field.
"""
import hashlib
import json
import os

from v14.bundle.build import APP_COPY, bundle_hash

START_FILE_SHA = "c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717"
START_HASH = "505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a"
REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "variants.json")


def dump(b):
    return json.dumps(b, sort_keys=True, indent=1, allow_nan=False) + "\n"


def main():
    if not os.environ.get("PITCHIQ_DATA"):
        raise SystemExit("PITCHIQ_DATA is not set")
    out_dir = os.path.join(os.environ["PITCHIQ_DATA"], "fits", "v14", "today2")
    os.makedirs(out_dir, exist_ok=True)
    raw = open(APP_COPY, "rb").read()
    assert hashlib.sha256(raw).hexdigest() == START_FILE_SHA, "the bundle file is not START's"
    text = raw.decode("utf-8")
    b = json.loads(text)
    assert b["hash"] == START_HASH == bundle_hash(b), "not START's bundle"
    assert dump(b) == text, "START's bundle does not round-trip byte for byte"
    p = b["pieces"]["p2_ball"]
    sizes = {"measured": p, "2x": 2 * p, "one": -1.0}
    rep = {"start_file_sha256": START_FILE_SHA, "start_hash": START_HASH, "p2_ball_measured": p, "variants": {}}
    for name, v in sizes.items():
        nb = json.loads(text)
        nb["pieces"]["p2_ball"] = v
        nb.pop("hash")
        nb["hash"] = bundle_hash(nb)
        out = dump(nb)
        chk = json.loads(out)
        chk["pieces"]["p2_ball"] = p
        chk["hash"] = START_HASH
        assert dump(chk) == text, name + ": another field changed"
        if name == "measured":
            assert out == text and nb["hash"] == START_HASH, "the measured variant is not START's file byte for byte"
        path = os.path.join(out_dir, "bundle_" + name + ".json")
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(out)
        sha = hashlib.sha256(out.encode("utf-8")).hexdigest()
        rep["variants"][name] = {"p2_ball": v, "hash": nb["hash"], "file_sha256": sha, "path": path,
                                 "same_file_as_start": out == text}
        print(f"{name}: p2_ball {v!r}, hash {nb['hash']}, file sha256 {sha}, same file as START: {out == text}")
    with open(REPORT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(rep, f, indent=1)
        f.write("\n")
    print("check 1 holds -> " + REPORT)


if __name__ == "__main__":
    main()
