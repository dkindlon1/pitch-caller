"""V1.4 job 10f: setup 6 tag pairs pooled toward their kind pair (Drew, Dec 7: D1-D5 option a).

A setup 6 tag pair (a `bonus` term of setup 6 in v14/job8/setups_measured.json) was fitted on top of its kind pair
(v14/job8/run.py:506-509), so its own numbers are what the tags add to the kind pair. "Pooled toward the kind pair" means
each of its own numbers is pulled toward zero, by an amount measured from the spread of the tag pairs themselves:

    for each number q (the five landed log-odds shifts ball, called, whiff, foul, inplay, and the in-play run change):
      U_q     = tag pairs with pitches and a usable x and s for q
      N       = sum of n_j over U_q                       (n_j = the term's pitch count)
      seen_q  = sum of n_j * x_jq^2 / N                   (spread seen around the kind pair, i.e. around zero)
      noise_q = sum of n_j * s_jq^2 / N                   (average error variance)
      T_q     = max(0, seen_q - noise_q)
      B_jq    = T_q / (T_q + s_jq^2)   (0 when T_q = 0)
      pooled  = B_jq * x_jq

Left out of U_q and pooled to 0 [D5]: a shift listed in the term's `at_bound` (job 8's fit stopped at its +-5 wall; its
error is not meaningful, v14/job8/report.py:96). A term with no in-play estimate keeps in-play None (setups.py turns it
into 0) and is left out of U_inplay. Terms with no pitches are not in the output (setups.py keeps their row as it is).
All 399 tag pairs are pooled the same way, including the 103 whose kinds have no setup 6 kind pair [D3]; one spread per
number across all tag pairs [D2]; the target is zero, the kind pair as it is in the bundle [D4]. setups.py then feeds the
pooled numbers through its existing lines, count pull included [D1].

The in-play error is job 8's: range90_inplay_aimed is estimate +- z se, times 100 and the aimed factor, z = 1.645
(v14/job8/report.py:64, :103-104; v14/job8/run.py:906), so s = (hi - lo) / (2 z aimed_factor).

pool_terms is a pure function: it reads and writes no file and uses nothing random.
"""
import math

SHIFTS = ("ball", "called", "whiff", "foul", "inplay")      # the five landed log-odds shifts (v14/job8/report.py:90)
INPLAY = "inplay_runs"                                      # the in-play run change per 100 balls in play (report.py:92)
NUMBERS = SHIFTS + (INPLAY,)
Z90 = 1.645                                                 # v14/job8/run.py:906


def is_tag_pair(t):
    return t["setup"] == 6 and t["role"] == "bonus"


def _finite(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def _need(v, what, name):
    if not _finite(v):
        raise ValueError(f"PARK: {what} of {name} is missing or not finite ({v!r})")
    return float(v)


def pool_terms(terms):
    """terms: the `terms` list of setups_measured.json. Returns (pooled, info).

    pooled: {index in terms: dict(logodds={outcome: value for the five}, inplay_per100=value or None)}, for every setup 6 tag
    pair with pitches. info: per number the spread table, per term n, x, s, B, pooled and what was left out and why."""
    rows = {}
    for j, t in enumerate(terms):
        if not is_tag_pair(t) or int(t["pitches"]) == 0:
            continue
        nm = t["name"]
        assert t["aimed_factor"] == 1, f"aimed factor of {nm} is not 1"
        assert t["value_source"] == "pro", f"value source of {nm} is not pro"
        at_bound = set(t.get("at_bound") or [])
        x, s, out = {}, {}, {}
        for q in SHIFTS:
            if q in at_bound:
                out[q] = "at the +-5 wall (at_bound)"
                x[q] = _need(t["landed_logodds"].get(q), f"landed_logodds[{q}]", nm)
                s[q] = None
                continue
            x[q] = _need(t["landed_logodds"].get(q), f"landed_logodds[{q}]", nm)
            s[q] = _need((t.get("se_logodds") or {}).get(q), f"se_logodds[{q}]", nm)
        Lr = t["inplay_runs_per100_landed"]
        if Lr is None:
            out[INPLAY] = "no in-play estimate (null)"
            x[INPLAY], s[INPLAY] = None, None
        else:
            x[INPLAY] = _need(Lr, "inplay_runs_per100_landed", nm)
            rg = t.get("range90_inplay_aimed")
            if not rg or len(rg) != 2:
                raise ValueError(f"PARK: range90_inplay_aimed of {nm} is missing")
            lo, hi = _need(rg[0], "range90_inplay_aimed[0]", nm), _need(rg[1], "range90_inplay_aimed[1]", nm)
            s[INPLAY] = (hi - lo) / (2 * Z90 * t["aimed_factor"])
        rows[j] = dict(name=nm, n=int(t["pitches"]), x=x, s=s, left_out=out)

    numbers = {}
    for q in NUMBERS:
        U = [j for j in sorted(rows) if q not in rows[j]["left_out"]]
        N = float(sum(rows[j]["n"] for j in U))
        seen = sum(rows[j]["n"] * rows[j]["x"][q] ** 2 for j in U) / N if N else 0.0
        noise = sum(rows[j]["n"] * rows[j]["s"][q] ** 2 for j in U) / N if N else 0.0
        T = max(0.0, seen - noise)
        numbers[q] = dict(terms_in_U=len(U), N=N, seen=seen, noise=noise, seen_minus_noise=seen - noise, T=T,
                          max_needed=(seen - noise) < 0)

    pooled, per_term = {}, {}
    for j in sorted(rows):
        r = rows[j]
        B, pv = {}, {}
        for q in NUMBERS:
            if q in r["left_out"]:
                B[q] = None
                pv[q] = None if q == INPLAY else 0.0
                continue
            T = numbers[q]["T"]
            B[q] = 0.0 if T == 0 else T / (T + r["s"][q] ** 2)
            pv[q] = B[q] * r["x"][q]
        pooled[j] = dict(logodds={q: pv[q] for q in SHIFTS}, inplay_per100=pv[INPLAY])
        per_term[j] = dict(index=j, name=r["name"], n=r["n"], x=r["x"], s=r["s"], B=B, pooled=pv, left_out=r["left_out"])
    info = dict(numbers=numbers, terms=per_term, n_tag_pairs=sum(1 for t in terms if is_tag_pair(t)),
                n_with_pitches=len(rows))
    return pooled, info
