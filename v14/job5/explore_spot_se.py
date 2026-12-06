"""job 5: sanity check of the spot table's game-bootstrap SE: gains on two random halves of the games."""
import numpy as np
from v14.bundle import build as B
d,_=B.load_single_a(); geo=B.zone_geometry(d); d=d[d.app_kind.notna()&d.delta_run_exp.notna()].copy(); miss,_n=B.load_miss()
cell=B.grid_cells(d); A,G=len(B.APP_KINDS),len(B.CGROUPS)
ai=d.app_kind.map({k:i for i,k in enumerate(B.APP_KINDS)}).to_numpy(); gi=d.cg.map({g:i for i,g in enumerate(B.CGROUPS)}).to_numpy()
si=(d.stand.to_numpy()!=d.p_throws.to_numpy()).astype(int); flat=((ai*2+si)*G+gi)*B.NCELL+cell; v=d.delta_run_exp.to_numpy(float)
Pz=np.stack([np.mean([B.cell_probs(a,*miss[B.APP_MISS[k]][:2]) for a in geo["zone_aims"]],0) for k in B.APP_KINDS for _ in (0,1)])
Pt=np.stack([np.stack([B.cell_probs(geo["third_aims"][s],*miss[B.APP_MISS[k]][:2]) for s in B.SPOTS]) for k in B.APP_KINDS for _ in (0,1)])
M=A*2*G*B.NCELL
def gains(w):
    S=np.bincount(flat,weights=v*w,minlength=M).reshape(A*2,G,B.NCELL); N=np.bincount(flat,weights=w,minlength=M).reshape(A*2,G,B.NCELL)
    return B._spot_gains(S,N,float(v.mean()),Pz,Pt)
games,gix=np.unique(d.game_pk.to_numpy(),return_inverse=True); rng=np.random.default_rng(7)
diffs=[]
for r in range(20):
    h=rng.permutation(len(games))<len(games)//2; wa=h[gix].astype(float); diffs.append(gains(wa)-gains(1-wa))
dd=np.stack(diffs); print("split-half: SD of (half A - half B)/2, median over cells:",float(np.median(dd.std(0)/2)))
print("    (each half's SE is about sqrt(2) x the full-data SE, so (A-B)/2 has SD = full-data SE)")
g0=gains(np.ones(len(d))); print("gain range",float(g0.min()),float(g0.max()))
