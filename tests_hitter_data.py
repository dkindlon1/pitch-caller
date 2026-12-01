"""v1.3 Part 1 tests: the college play-by-play parser on short synthetic lines (no archive needed), the held-out guard,
and ingest helpers. usage: python3 tests_hitter_data.py"""
import sys
from hitter_data import parse, ingest, assert_not_heldout, fit_seasons, HeldOutSeasonError

FAILS = []


def check(name, cond, detail=""):
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond else f"  ({detail})"))
    if not cond:
        FAILS.append(name)


def game(lines, away="Away U", home="Home U", lineups=()):
    """lines: [(label, text, away_score, home_score)] -> parse_game output"""
    plays = [(i + 1, lab, txt, a, h) for i, (lab, txt, a, h) in enumerate(lines)]
    return parse.parse_game(plays, lineups, away, home)


T1, B1 = "Away U - Top of 1st", "Home U - Bottom of 1st"


def L(label, text, a="", h=""):
    return (label, text, a, h)


# ---------- pitch strings ----------
def t_pitch_strings():
    pas, _, _ = game([L(T1, "A. Able walked (3-2 BBFBKB)."), L(T1, "B. Baker struck out looking (1-2 BKFK)."),
                      L(T1, "C. Cole struck out swinging (2-2 BSBFS)."), L(T1, "D. Dunn grounded out to ss (0-1 K)."),
                      L(T1, "E. Ely flied out to cf (0-0).")])
    check("walk letters kept", pas[0]["pitches"] == "BBFBKB" and pas[0]["balls"] == 3 and pas[0]["strikes"] == 2)
    check("struck out looking ends in K", pas[1]["result"] == "K_L" and pas[1]["pitches"][-1] == "K")
    check("struck out swinging ends in S", pas[2]["result"] == "K_S" and pas[2]["pitches"][-1] == "S")
    check("count replay: walk (count before the last B)", pas[0]["count_ok"] is True, pas[0])
    check("count replay: in play (string reaches count)", pas[3]["count_ok"] is True)
    check("count only: no letters, count kept", pas[4]["pitches"] is None and pas[4]["balls"] == 0)
    check("replay rule: fouls stop at two strikes", parse.replay("FFFFB") == (1, 2))
    check("inconsistent string flagged", parse.count_consistent(2, 1, "BK", "GO") is False)


# ---------- results ----------
def t_results():
    cases = {
        "X. Xu hit by pitch (0-1 K).": "HBP", "X. Xu intentionally walked.": "IBB", "X. Xu singled to left field.": "1B",
        "X. Xu doubled down the lf line.": "2B", "X. Xu tripled to right center.": "3B", "X. Xu homered to left field, RBI.": "HR",
        "X. Xu reached first on an error by ss.": "E", "X. Xu reached on a fielding error by 3b.": "E",
        "X. Xu reached on a fielder's choice.": "FC", "X. Xu reached on catcher's interference.": "CI",
        "X. Xu popped up to 2b.": "PO", "X. Xu lined out to cf.": "LO", "X. Xu fouled out to c.": "FOUL_O",
        "X. Xu out at first p to 2b, SAC, bunt.": "SH", "X. Xu flied out to rf, SF, RBI.": "SF",
        "X. Xu sacrifice fly to right center putout by cf, RBI.": "SF", "X. Xu struck out.": "K",
        "X. Xu grounded into double play ss to 2b to 1b.": "GDP", "X. Xu infield singled to short.": "1B",
    }
    for text, want in cases.items():
        pas, _, _ = game([L(T1, text)])
        got = pas[0]["result"] if pas else None
        check(f"result {want}: {text}", got == want, got)
    pas, _, _ = game([L(T1, "X. Xu infield singled to short.")])
    check("batter name strips 'infield'", pas[0]["batter"] == "X. Xu", pas[0]["batter"])
    pas, _, _ = game([L(T1, "X. Xu struck out swinging, reached first on a wild pitch (1-2 BSKS).")])
    check("dropped third strike reaches", pas[0]["result"] == "K_S_reached" and pas[0]["outs_on_play"] == 0)
    pas, _, _ = game([L(T1, "X. Xu struck out swinging, out at first c to 1b (1-2 BKFS).")])
    check("dropped third strike thrown out = one out", pas[0]["outs_on_play"] == 1, pas[0]["outs_on_play"])


# ---------- ball in play ----------
def t_bip():
    t = lambda s: game([L(T1, s)])[0][0]
    check("grounder to ss: ground, left", (t("X. Xu grounded out to ss.")["bip_type"], t("X. Xu grounded out to ss.")["bip_dir"]) == ("ground", "L"))
    check("single through the right side: ground, right", (t("X. Xu singled through the right side.")["bip_type"],
                                                            t("X. Xu singled through the right side.")["bip_dir"]) == ("ground", "R"))
    check("double down the lf line: left", t("X. Xu doubled down the lf line.")["bip_dir"] == "L")
    check("single up the middle: center ground", (t("X. Xu singled up the middle.")["bip_type"], t("X. Xu singled up the middle.")["bip_dir"]) == ("ground", "C"))
    check("to right center: RC", t("X. Xu tripled to right center.")["bip_dir"] == "RC")
    check("bunt", t("X. Xu singled to third base, bunt.")["bip_type"] == "bunt")
    check("popped up: pop", t("X. Xu popped up to 2b.")["bip_type"] == "pop")
    check("fouled out to lf: fly", t("X. Xu fouled out to lf.")["bip_type"] == "fly")
    check("liner", t("X. Xu lined out to 3b.")["bip_type"] == "line")
    check("walk: no ball in play", t("X. Xu walked.")["in_play"] == 0 and t("X. Xu walked.")["bip_type"] is None)


# ---------- game state ----------
def t_state():
    pas, lines, info = game([
        L(T1, "A. Able singled to left field."),
        L(T1, "B. Baker walked; A. Able advanced to second."),
        L(T1, "C. Cole doubled to left center, 2 RBI; B. Baker scored; A. Able scored."),     # two runners score
        L(T1, "D. Dunn grounded out to 2b; C. Cole advanced to third."),
        L(T1, "C. Cole scored on a wild pitch."),                                                # mid-PA runner event
        L(T1, "E. Ely struck out swinging (1-2 KBSS)."),
        L(T1, "F. Fox flied out to cf."),
        L(B1, "G. Gee reached first on a throwing error by 3b, advanced to second."),           # error on the throw
        L(B1, "H. Hall pinch hit for I. Ivy."),                                                  # substitution mid-inning
        L(B1, "H. Hall singled to center field, RBI; G. Gee scored, unearned."),
        L(B1, "H. Hall stole second."),                                                          # steal during next PA
        L(B1, "J. Jones walked (3-1 BKBBB)."),
        L(B1, "K. King grounded into double play ss to 2b to 1b; J. Jones out on the play."),
        L(B1, "L. Lee popped up to ss."),
    ])
    p = {x["batter"]: x for x in pas}
    check("bases before: runner on first", p["B. Baker"]["bases_before"] == "100")
    check("bases before: first and second", p["C. Cole"]["bases_before"] == "110")
    check("two runners score on one play", p["C. Cole"]["runs_on_play"] == 2)
    check("runner to third on a ground out (the wild pitch comes during the next PA)",
          p["E. Ely"]["bases_before"] == "001" and p["E. Ely"]["outs_before"] == 1,
          (p["E. Ely"]["bases_before"], p["E. Ely"]["outs_before"]))
    check("wild-pitch run counted during E. Ely's PA", p["E. Ely"]["mid_pa_events"] == 1)
    check("top 1st: 3 runs total", info["halves"][0]["runs"] == 3 and info["halves"][0]["outs_final"] == 3)
    check("runs rest of inning from A. Able's PA = 3", p["A. Able"]["runs_rest_inning"] == 3)
    check("error on throw: batter to second", p["H. Hall"]["bases_before"] == "010", p["H. Hall"]["bases_before"])
    check("pinch hitter takes the batting slot", p["H. Hall"]["slot"] == 2)
    check("steal interrupts J. Jones's PA: bases before the PA = first", p["J. Jones"]["bases_before"] == "100",
          p["J. Jones"]["bases_before"])
    check("double play: two outs", p["K. King"]["outs_on_play"] == 2, p["K. King"]["outs_on_play"])
    check("bottom 1st ends with 3 outs", info["halves"][1]["outs_final"] == 3, info["halves"][1]["outs_final"])
    check("final score parsed", info["final_parsed"] == [3, 1], info["final_parsed"])


def t_more_state():
    pas, _, info = game([
        L(T1, "A. Able walked."), L(T1, "B. Baker walked."), L(T1, "C. Cole walked."),
        L(T1, "D. Dunn walked."),            # bases loaded walk with silent runners: forced run
        L(T1, "E. Ely grounded into double play 3b to c to 1b."),   # runner out not written: inferred
        L(T1, "F. Fox singled to third base, bunt; B. Baker advanced to third."),
        L(T1, "G. Gee out at second c to ss, caught stealing."),     # not on base: still an out
    ])
    p = {x["batter"]: x for x in pas}
    check("bases-loaded walk forces in a run", p["D. Dunn"]["runs_on_play"] == 1, p["D. Dunn"]["runs_on_play"])
    check("double play with a silent runner: two outs", p["E. Ely"]["outs_on_play"] == 2)
    check("comma names don't move the batter ('to third base' is the ball, not him)",
          parse.batter_dest_of("1B", " to third base, bunt") == 1)
    pas, _, info = game([L(T1, "Potvin, C. doubled to right center."),
                         L(T1, "Smith, J. singled to third base, bunt; Potvin, C. advanced to third.")])
    check("'Last, F.' names: batter on first, runner on third, no run", info["final_parsed"] == [0, 0] and
          pas[1]["runs_on_play"] == 0, (info["final_parsed"], pas[1]["runs_on_play"]))
    # Presto "(n out)" corrects the state
    pas, _, info = game([L("Away U Top of 1st Inning", "Able flied out to cf. (1 out)"),
                         L("Away U Top of 1st Inning", "Baker reached on a fielder's choice. (1 out)"),
                         L("Away U Top of 1st Inning", "Cole lined out to ss. (2 out)"),
                         L("Away U Top of 1st Inning", "Dunn grounded out to 3b. (3 out)")])
    check("Presto inning label and (n out)", info["halves"][0]["half"] == "top" and info["halves"][0]["outs_final"] == 3)
    pas, _, info = game([L(T1, "Larson,Colin walked."), L(T1, "Gallo,Luke walked; Larson,Colin advanced to second base."),
                         L(T1, "Solier,Julio singled, RBI; Larson,Colin scored from second base; "
                               "Gallo,Luke advanced from first base to third base."),
                         L(T1, "Wang,Nick walked.")])
    check("'advanced from first base to third base'", pas[3]["bases_before"] == "101" and info["final_parsed"] == [1, 0],
          (pas[3]["bases_before"], info["final_parsed"]))
    pas, _, _ = game([L(T1, "A. Able placed on second."), L(T1, "B. Baker singled to left field; A. Able scored.")])
    check("extra-inning runner placed on second", pas[0]["bases_before"] == "010" and pas[0]["runs_on_play"] == 1,
          (pas[0]["bases_before"], pas[0]["runs_on_play"]))


# ---------- people ----------
def t_people():
    lu = [("away", "Away U", 1, "Able, Al", "cf"), ("away", "Away U", 2, "Ross, Ray", "p"),
          ("home", "Home U", 1, "Gee, Gus", "ss"), ("home", "Home U", 2, "Park, Pat", "p"),
          ("home", "Home U", 3, "p Quinn, Quin", "p")]
    pas, _, _ = game([L(T1, "A. Able singled."), L(T1, "Q. Quinn to p for P. Park."), L(T1, "B. Baker walked."),
                      L(B1, "G. Gee grounded out to ss.")], lineups=lu)
    check("starter from the lineup pitches first", pas[0]["pitcher"] == "Park, Pat", pas[0]["pitcher"])
    check("pitching change by the fielding team", pas[1]["pitcher"] == "Q. Quinn", pas[1]["pitcher"])
    check("other side's starter", pas[2]["pitcher"] == "Ross, Ray", pas[2]["pitcher"])
    pas, _, _ = game([L(T1, "A. Able singled."), L(T1, "M. McKenzie to p."), L(T1, "/ for L. Lincoln."),
                      L(T1, "B. Baker walked.")])
    check("'/ for' continuation names the replaced starter", pas[0]["pitcher"] == "L. Lincoln" and
          pas[1]["pitcher"] == "M. McKenzie", (pas[0]["pitcher"], pas[1]["pitcher"]))
    pas, _, _ = game([L(T1, "Able,Al singled."), L(T1, "ME pitching change: Donlin,Jack replaces Stabley,Thomas."),
                      L(T1, "Baker,Bo walked.")])
    check("'pitching change: X replaces Y' changes the pitcher and names the starter",
          pas[0]["pitcher"] == "Stabley,Thomas" and pas[1]["pitcher"] == "Donlin,Jack", (pas[0]["pitcher"], pas[1]["pitcher"]))
    check("name keys: 'S. Pace' = 'Pace, Sawyer'", parse.same_person("S. Pace", "Pace, Sawyer"))
    check("name keys: 'PACE' = 'Sawyer Pace'", parse.same_person("PACE", "Sawyer Pace"))
    check("name keys: different initials differ", not parse.same_person("S. Pace", "T. Pace"))


# ---------- grouped StatCrew paragraphs ----------
def t_grouped():
    txt = ("Arkansas 3rd - Spanberger C to dh. Spanberger C grounded out to 2b (1-0 B). Bernal, M. flied out to lf "
           "(0-1 K). Pennell, T. walked (3-0 BBBB). Cole, E. reached on a fielding error by 2b (3-2 KFBFFBFB); "
           "Pennell, T. advanced to third. Catron, A. flied out to lf (1-2 FFB). 0 runs, 0 hits, 1 error, 2 LOB.")
    pas, lines, info = game([("Arkansas 3rd -", txt, "", "")], away="Eastern Illinois", home="Arkansas")
    check("grouped paragraph split into plays", [p["batter"] for p in pas] ==
          ["Spanberger C", "Bernal, M.", "Pennell, T.", "Cole, E.", "Catron, A."], [p["batter"] for p in pas])
    check("grouped half is the home team's (bottom)", info["halves"][0]["half"] == "bottom")
    check("grouped: 3 outs", info["halves"][0]["outs_final"] == 3, info["halves"][0]["outs_final"])
    wrapped = [("FLORIDA 1st -", "FLORIDA 1st - Tucker walked (3-2). Kennedy grounded out to 3b, SAC, bunt", "", ""),
               ("FLORIDA 1st -", "(0-1); Tucker advanced to second. Smith flied out to rf (0-1). Lee", "", ""),
               ("FLORIDA 1st -", "struck out looking (1-2). 0 runs, 0 hits, 0 errors, 1 LOB.", "", "")]
    pas, _, info = game(wrapped, away="FLORIDA", home="Mississippi State")
    check("wrapped rows rejoined", [p["batter"] for p in pas] == ["Tucker", "Kennedy", "Smith", "Lee"],
          [p["batter"] for p in pas])
    check("wrapped: count carried across the row break", pas[1]["balls"] == 0 and pas[1]["strikes"] == 1)


# ---------- non-plays ----------
def t_nonplay():
    for s in ["Offensive timeout (ECU)", "UCI coach visits mound. Pitches: 59, 38 strikes.",
              "MIFL position change: Milano,Gabriel remains in the game at 3b", "Tommy Atkinson Failed pickoff attempt.",
              "Distance:402 Exit velo:104 mph.", "No play."]:
        k, _ = parse.classify(s, parse.State())
        check(f"non-play: {s[:40]}", k == "nonplay", k)
    k, _ = parse.classify("MIFL substitution: Milano,Gabriel pinch hitting for Torres,Michael.", parse.State())
    check("'substitution: ... pinch hitting for' is a sub", k == "sub", k)


# ---------- ingest helpers ----------
def t_ingest():
    check("dates: 4/19/2025", ingest.date_iso("4/19/2025") == "2025-04-19")
    check("dates: Mar 21, 2025", ingest.date_iso("Mar 21, 2025") == "2025-03-21")
    check("season from Presto url 2023-24 -> 2024", ingest.season_of("", "https://x.edu/sports/bsb/2023-24/boxscores/a.xml") == 2024)
    check("same team: Middle Tenn. ~ Middle Tennessee", ingest.same_team("Middle Tenn.", "Middle Tennessee"))
    check("different teams", not ingest.same_team("Florida", "Georgia"))


# ---------- held-out guard ----------
def t_heldout():
    check("2025 allowed", assert_not_heldout(2025) == 2025)
    for bad in (2026, "2026", 2027, None, "Unknown"):
        try:
            assert_not_heldout(bad); tripped = False
        except HeldOutSeasonError:
            tripped = True
        check(f"held-out guard trips on {bad!r}", tripped)
    try:
        fit_seasons([2023, 2024, 2025, 2026]); tripped = False
    except HeldOutSeasonError:
        tripped = True
    check("fit_seasons refuses a list containing 2026", tripped)
    # Step 6: the unlock opens only with the literal --drew-go, and the final test refuses to run without it
    from hitter_data import _final_test_unlock
    for token in (None, "", "yes", "--drew_go", True):
        try:
            _final_test_unlock(2026, token); opened = True
        except HeldOutSeasonError:
            opened = False
        check(f"held-out unlock refuses token {token!r}", not opened)
    try:
        assert_not_heldout(2026); tripped = False
    except HeldOutSeasonError:
        tripped = True
    check("2026 still held out after refused unlocks", tripped)
    import os as _os, subprocess as _sp
    r = _sp.run([sys.executable, "-m", "hitter_data.final_test"], capture_output=True, text=True,
                cwd=_os.path.dirname(_os.path.abspath(__file__)))
    # plan v5 C4: Step 6 ran on Nov 27 (results/v13step6/RAN.json), so every mode now refuses (exit 3)
    check("final_test refuses after Step 6 (results/v13step6/RAN.json): exit 3", r.returncode == 3 and "REFUSING" in r.stdout)
    r2 = _sp.run([sys.executable, "-m", "hitter_data.final_test", "--drew-go"], capture_output=True, text=True,
                 cwd=_os.path.dirname(_os.path.abspath(__file__)))
    check("final_test --drew-go refuses too: 2026 is spent", r2.returncode == 3 and "REFUSING" in r2.stdout)
    from hitter_data.final_test import RULE
    check("final_test's pass rule keeps the 0.002 minimum", "0.002" in RULE)
    # ruling 49: pass = beats raw v1.2 by more than 2 SE AND by at least 0.002 nats per pitch (pure function; no 2026 path)
    from hitter_data.final_test import passes, MIN_EFFECT
    check("Step 6 MIN_EFFECT is 0.002", MIN_EFFECT == 0.002, MIN_EFFECT)
    for diff, se, want, why in ((-0.0300, 0.0010, True, "big gain, small SE"),
                                (-0.0030, 0.0020, False, "clears 0.002, not 2 SE"),
                                (-0.0015, 0.0001, False, "clears 2 SE (z -15), under 0.002"),
                                (-0.0020, 0.0005, True, "exactly 0.002, z -4"),
                                (-0.0019999, 0.0001, False, "just under 0.002"),
                                (-0.0040, 0.0020, False, "exactly 2 SE is not more than 2 SE"),
                                (+0.0050, 0.0010, False, "core worse"),
                                (0.0, 0.0, False, "no difference")):
        check(f"pass rule: {why} -> {want}", passes(diff, se) is want, (diff, se))
    # the 2025 numbers (h3 harness; Part 8 = the Part 13 rescore, byte-identical): all four pass the new rule
    for lv, diff, se in (("D1", -0.03055, 0.00078), ("D2", -0.02927, 0.00110), ("D3", -0.03275, 0.00204),
                         ("HS", -0.00402, 0.00073)):
        check(f"pass rule on 2025 {lv} ({diff:+.5f}, SE {se:.5f}) -> PASS", passes(diff, se))


# ---------- representativeness (task D) ----------
def t_represent():
    from hitter_data import represent as rp
    check("full: 9 of 10 lettered", rp.is_full(10, 9, 0))
    check("full: 8 lettered + one first-pitch 0-0 in play", rp.is_full(10, 8, 1))
    check("not full: 0-0 alone does not make a game full", not rp.is_full(10, 0, 10))
    check("not full: 8 of 10", not rp.is_full(10, 8, 0))
    r, se = rp.ratio([2, 2, 2], [10, 10, 10])
    check("ratio: equal games -> rate exact, SE 0", abs(r - 0.2) < 1e-12 and se < 1e-12, (r, se))
    r, se = rp.ratio([1, 3], [10, 10])
    # residuals 1-2=-1, 3-2=+1 -> sum sq 2 /(n-1)=2 /n=1 /dbar^2=100 -> var 0.01 -> SE 0.1
    check("ratio: two games -> 0.2 with game-clustered SE 0.1", abs(r - 0.2) < 1e-12 and abs(se - 0.1) < 1e-12, (r, se))
    check("ratio: one game -> no SE", rp.ratio([1], [3]) == (None, None))
    rows = [("D1", 2025, True, 40, 8, 4, 1, 9, 1), ("D1", 2025, False, 38, 6, 5, 0, 7, 0),
            ("D1", 2025, True, 42, 9, 3, 2, 11, 2), ("D1", 2025, False, 36, 7, 4, 1, 5, 1)]
    t = rp.summarize(rows)
    check("summarize: one level-season, 4 games, 2 full", t[0][:5] == ["D1", 2025, 4, 2, "0.500"], t[0][:5])
    check("summarize: full K% = 17/82", t[0][5] == f"{17 / 82:.4f}", t[0][5])


# ---------- refit_all driver (buildout Part 4) ----------
def t_refit_all():
    import os, tempfile, types
    from hitter_data import refit_all as ra
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "A", "2025"))
        p = os.path.join(d, "A", "2025", "2025-04-01.csv.gz")
        open(p, "wb").write(b"x")
        f1 = ra.statcast_fingerprint(d)
        check("fingerprint stable when nothing changes", f1 == ra.statcast_fingerprint(d))
        open(os.path.join(d, "A", "2025", "2025-04-02.csv.gz"), "wb").write(b"y")
        check("fingerprint changes when a Statcast file lands", f1 != ra.statcast_fingerprint(d))
    args = types.SimpleNamespace(skip_ingest=False, skip_zone=False, force_zone=False)
    steps = {n: r for n, _, _, r in ra.plan(args, {"statcast_fingerprint": "abc"}, "abc")}
    check("zone skipped when Statcast unchanged", steps["zone"] is not None, steps["zone"])
    check("fits always run", all(steps[k] is None for k in ("fit_count", "fit_runs", "situation", "traits", "score",
                                                             "fit_count_hs")))
    steps = {n: r for n, _, _, r in ra.plan(args, {"statcast_fingerprint": "abc"}, "def")}
    check("zone runs when new Statcast landed", steps["zone"] is None)
    args.skip_ingest = True
    check("--skip-ingest skips ingest", {n: r for n, _, _, r in ra.plan(args, {}, "x")}["ingest"] == "--skip-ingest")
    names = [n for n, _, _, _ in ra.STEPS]
    check("score runs after fit_count", names.index("score") > names.index("fit_count"))
    check("no step passes the held-out season", all(str(ra.HELDOUT_SEASON) not in " ".join(a) for _, _, a, _ in ra.STEPS))
    txt = ra.summarize([("fit_count", 0, 12.0, None, None), ("zone", None, 0, None, "no new Statcast since the last run")], 0)
    check("summary labeled PROVISIONAL and lists skipped steps",
          "PROVISIONAL" in txt and "skipped (no new Statcast" in txt and "| fit_count | ok |" in txt)


for t in (t_pitch_strings, t_results, t_bip, t_state, t_more_state, t_people, t_grouped, t_nonplay, t_ingest, t_heldout,
          t_represent, t_refit_all):
    t()
print(f"\n{'FAILED ' + str(len(FAILS)) if FAILS else 'all passed'}")
sys.exit(1 if FAILS else 0)
