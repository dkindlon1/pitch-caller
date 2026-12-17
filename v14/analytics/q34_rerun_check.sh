#!/usr/bin/env bash
# A0 Q3/Q4: rerun the first 22 pitchers of both planted runs from scratch and compare with the stored rows.
# The stored files are copied aside first and put back after (sha256 printed before and after).
set -e
cd "$(dirname "$0")/../.."
O=v14/analytics/out; T=$(mktemp -d)
for f in q34_raw q34_ratio_raw; do cp $O/$f.jsonl $T/$f.keep; done
cp $O/q34_run_log.txt $T/log1; cp $O/q34_ratio_run_log.txt $T/log2
sha256sum $O/q34_raw.jsonl $O/q34_ratio_raw.jsonl | sed 's/^/before: /'
node v14/analytics/q34_planted.js 22 200 > /dev/null
node v14/analytics/q34_planted.js 22 200 ratio > /dev/null
python - "$T" <<'PY'
import json, sys
T = sys.argv[1]
for f in ['q34_raw', 'q34_ratio_raw']:
    new = sorted(l for l in open(f'v14/analytics/out/{f}.jsonl', encoding='utf8').read().split('\n') if l)
    old = sorted(l for l in open(f'{T}/{f}.keep', encoding='utf8').read().split('\n') if l and json.loads(l)['i'] < 22)
    print(f'{f}: rerun rows {len(new)}, stored rows for pitchers 0-21 {len(old)}, byte-identical: {old == new}')
PY
for f in q34_raw q34_ratio_raw; do cp $T/$f.keep $O/$f.jsonl; done
cp $T/log1 $O/q34_run_log.txt; cp $T/log2 $O/q34_ratio_run_log.txt
sha256sum $O/q34_raw.jsonl $O/q34_ratio_raw.jsonl | sed 's/^/after:  /'
