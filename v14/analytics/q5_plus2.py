# A0 question 5: "+2 mph" in whiffs-per-swing points from 23.0% (the model's rate at his norm, on 2023 swings), for each
# fit slope in out/q5_velo.txt's sensitivity table. Reads only that file; no data access.
import math, re
txt = open('v14/analytics/out/q5_velo.txt', encoding='utf8').read()
p0 = 0.230
lg = math.log(p0 / (1 - p0))
for w, b in re.findall(r'^\s*within\s+(\d+) mph: fit ([0-9.]+)', txt, re.M):
    b = float(b); p = 1 / (1 + math.exp(-(lg + 2 * b)))
    print(f'swings within {w:>2} mph: slope {b:.4f}: 23.0% -> {100*p:.1f}% (+{100*(p-p0):.2f} points)')
