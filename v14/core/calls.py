"""V1.4 core, stage 1: the calls (pitch x target) and how each target maps onto V1.3's aim points.

Targets (docs/SPEC_v14_output_contract.md): broad areas zone / up / down / glove / arm, exact spots up_in / up_away /
down_in / down_away, chase spots chase_up / chase_down (both for every pitch).

Don't count the miss twice: each V1.3 grid target is an AIM point whose outcome already carries V1.3's landing spread.
A broad area is aimed at its centre, so it is the interpolation of the grid aim points around that centre (barycentric
weights on V1.3's GEO_Q aim positions), not a spread of aims around the centre (the spike's version, which added a
second miss on top of the first):
  zone  = aim (0, 0)        = middle
  up    = aim (0, +4)       = 1/2 middle + 1/4 up-in + 1/4 up-away
  down  = aim (0, -4)       = 1/2 middle + 1/2 down-middle
  glove / arm = aim (+-3.3, 0) = 1/2 middle + 1/4 up-<side> + 1/4 down-<side>   (glove side = away from a same-side hitter)
Interpolating aims 8 in apart adds at most sqrt(0.25 * 8^2) = 4 in of extra spread in quadrature to V1.3's ~13 in.
"""
import numpy as np

GRID = ("up-in", "up-away", "down-in", "down-away", "middle", "down-middle", "chase_up", "chase_down")
NG = len(GRID)
G_CHASE_UP, G_CHASE_DOWN = 6, 7
TGT = ("zone", "up", "down", "glove", "arm", "up_in", "up_away", "down_in", "down_away", "chase_up", "chase_down")
NT = len(TGT)
T_EXACT = (5, 6, 7, 8)
T_CHASE = (9, 10)
BROAD = (0, 1, 2, 3, 4)
LABEL = {"zone": "zone (aim middle)", "up": "up half", "down": "down half", "glove": "glove-side half",
         "arm": "arm-side half", "up_in": "up and in", "up_away": "up and away", "down_in": "down and in",
         "down_away": "down and away", "chase_up": "chase above the zone", "chase_down": "chase below the zone"}
KIND = {t: ("broad" if i in BROAD else ("exact" if i in T_EXACT else "chase")) for i, t in enumerate(TGT)}
G_UP = np.array([1, 1, 0, 0, 0, 0, 1, 0], float)
G_DOWN = np.array([0, 0, 1, 1, 0, 1, 0, 1], float)
G_MID = np.array([0, 0, 0, 0, 1, 0, 0, 0], float)
G_IN = np.array([1, 0, 1, 0, 0, 0, 0, 0], float)
G_AWAY = np.array([0, 1, 0, 1, 0, 0, 0, 0], float)
G_CORNER = np.array([1, 1, 1, 1, 0, 0, 0, 0], float)
G_CHASEV = np.array([0, 0, 0, 0, 0, 0, 1, 1], float)
G_ZONE = 1.0 - G_CHASEV
CENTER = {"up-in": (20 / 3, 8.0), "up-away": (-20 / 3, 8.0), "down-in": (20 / 3, -8.0), "down-away": (-20 / 3, -8.0),
          "middle": (0.0, 0.0), "down-middle": (0.0, -8.0), "chase_up": (0.0, 18.0), "chase_down": (0.0, -18.0)}


def target_weights(same_side):
    """W[t, g]: target t as a mix of V1.3 grid aim points (rows sum to 1)"""
    glove, arm = ("away", "in") if same_side else ("in", "away")
    W = np.zeros((NT, NG))
    gi = {g: i for i, g in enumerate(GRID)}
    W[0, gi["middle"]] = 1.0
    W[1, gi["middle"]], W[1, gi["up-in"]], W[1, gi["up-away"]] = 0.5, 0.25, 0.25
    W[2, gi["middle"]], W[2, gi["down-middle"]] = 0.5, 0.5
    for t, side in ((3, glove), (4, arm)):
        W[t, gi["middle"]], W[t, gi[f"up-{side}"]], W[t, gi[f"down-{side}"]] = 0.5, 0.25, 0.25
    for t, g in ((5, "up-in"), (6, "up-away"), (7, "down-in"), (8, "down-away"), (9, "chase_up"), (10, "chase_down")):
        W[t, gi[g]] = 1.0
    return W


def contains(same_side):
    """the broad areas that contain each exact spot (for the 'exact only when clearly better' gate)"""
    glove, arm = ("away", "in") if same_side else ("in", "away")
    side_t = {glove: 3, arm: 4}
    return {5: (0, 1, side_t["in"]), 6: (0, 1, side_t["away"]), 7: (0, 2, side_t["in"]), 8: (0, 2, side_t["away"])}


def center_in(t, same_side):
    W = target_weights(same_side)[TGT.index(t)]
    x = sum(W[g] * CENTER[GRID[g]][0] for g in range(NG))
    z = sum(W[g] * CENTER[GRID[g]][1] for g in range(NG))
    return [round(x, 2), round(z, 2)]
