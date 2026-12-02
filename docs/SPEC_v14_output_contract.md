# V1.4 engine output contract and deletion list (Dec 2)

## What the engine returns (`callV14` in JS, `call_v14` in Python; identical fields)

```
{
  version: "1.4.0",
  pick:  { pitch, target, prob },            // the call shown to the coach
  alt:   { pitch, target, prob } | null,     // the best call with a different pitch OR a different area, shown small
  mix:   [ { pitch, target, prob } ],        // every allowed call with prob >= 0.005, sorted high to low
  targets: { <target id>: { kind, label, center_in, size_in } },   // only the ids used in pick / alt / mix
  why: {
    line: "Fastball, down half: he's late on the fastball, and the slider isn't landing today.",
    mixing: true | false,                    // true when the pick comes from a mix (the hitter would sit on a pure call)
    decided_by_rule: <rule id> | null,       // set when a hard rule decided the call
    terms: [ { id, label, source: "data" | "logic" | "rule", group: 1 | 2 | null, effect_runs } ]   // largest first
  },
  limits: {
    zeroed: [ { rule, calls } ],             // hard rules that removed calls
    group2_odds_on_pick: x                   // <= 2.0 by construction (each Group 2 idea <= 1.5x)
  },
  beliefs: {
    landing: { <pitch>: { strike_rate_today, n_today, sure_better_than_fb } },
    hitter:  { sitting: { <class>: p }, sharpness_prior: <value> }
  },
  diag: { converged: bool, residual, fill_ms, solve_ms, call_ms }
}
```

**Target ids:**
- **Broad areas:** `zone`, `up`, `down`, `glove`, `arm`.
- **Exact spots:** `up_in`, `up_away`, `down_in`, `down_away`.
- **Chase:** `chase_up`, `chase_down`.

`size_in` is the area to show on the iPad and watch, from that pitcher's miss spread at that level. It is labelled
inferred until aim data exists.

**Display rules:**
- The iPad shows the pitch, the target area, the why line and the alt.
- The watch shows the pitch and the target label.
- When `mixing` is true, the why line says so in plain words.

**During the switch:** while V1.3 is still the shipped engine, a shim maps the result to V1.3's fields
(`pick.name`, `pick.q`, `dist[]`), so the app runs on either engine behind the version switch. The shim is deleted with
V1.3.

## What gets deleted when V1.4 ships (not before)
- **engine.py / app/engine.js, the rule layer (about 500 lines each):**
  - `apply_fb_floor` and the HS floor table;
  - `hitters_count_floor` and the `_hc_*` helpers (fades, ramps);
  - `cap_hot` and `cap_reads`, with the no-tap baseline cache;
  - the flat credits in `coach_credit` and `setup_payoff` (replaced by measured effects or Group 2 nudges);
  - `tie_break`;
  - the stakes and big-spot patches;
  - the `landing_hot` on/off switch;
  - the 2^k band / fade blend in `root_call`;
  - the hand-set repetition penalty;
  - the runner-on-3rd ground-ball credit;
  - the fouled-straight-back read;
  - the nine dead v0.8 parameters.
- **Tests:** suites and checks that exist only to pin those rules (for example floor and cap checks in
  `tests_audit_v13.py` and `hard_checks_v13.py`'s hit-hard-once step) are retired by name in the ship commit, each with
  its replacement property test. Never left red.
- **The policy keys** in `data_tables/policy_v13.json` for floors, caps and coach credits.
