"""job 5: why chase_down's in-play adjustment comes out above 0. Decomposes the aimed comparison."""
import numpy as np
from v14.bundle import build as B
d,_=B.load_single_a(); geo=B.zone_geometry(d); miss,_n=B.load_miss()
cell=B.grid_cells(d); K=len(B.KINDS); G=len(B.CGROUPS)
ki=d.hs_kind.map({k:i for i,k in enumerate(B.KINDS)}).to_numpy(); gi=d.cg.map({g:i for i,g in enumerate(B.CGROUPS)}).to_numpy()
y=d.y.to_numpy(); dre=d.delta_run_exp.fillna(0).to_numpy(); flat=(ki*G+gi)*B.NCELL+cell
C=np.bincount(flat*6+y,minlength=K*G*B.NCELL*6).astype(float).reshape(K,G,B.NCELL,6); R=B.pulled_rates(C)
ip=y==5; S=np.bincount(flat[ip],weights=dre[ip],minlength=K*G*B.NCELL).reshape(K,G,B.NCELL); N=np.bincount(flat[ip],minlength=K*G*B.NCELL).astype(float).reshape(K,G,B.NCELL)
V,_=B.pulled_means(S,N,float(dre[ip].mean()))
def bipv(P,k,g,R=R,V=V): w=P*R[k,g,:,5]; return (w*V[k,g]).sum()/w.sum()
def bipraw(P,k,g):
    n=C[k,g].sum(-1); r=np.where(n>0,C[k,g,:,5]/np.maximum(n,1),0); v=np.where(N[k,g]>0,S[k,g]/np.maximum(N[k,g],1),0); w=P*r; return (w*v).sum()/w.sum()
e_in,e_away,W=geo["e_in"],geo["e_away"],geo["width"]; xc=(e_away-e_in)/2
for kn,mk in [("Fastball","FB"),("Curveball","CB"),("Slider","SL"),("Change-Up","CH")]:
    k=B.KINDS.index(kn); sx,sz=miss[mk][0],miss[mk][1]
    Pz=np.mean([B.cell_probs(a,sx,sz) for a in geo["zone_aims"]],0)
    Pzc=np.mean([B.cell_probs(a,sx,sz) for a in geo["zone_aims"] if abs(a[0]-xc)<1e-9],0)   # middle column only
    Pd=B.cell_probs([0,-0.5],sx,sz); Pdz=np.mean([B.cell_probs([a[0],-0.5],sx,sz) for a in geo["zone_aims"]],0)  # dirt, spread across width
    for g,cg in enumerate(B.CGROUPS[:3]):
        print(f"{kn[:5]} {cg:6} pulled: down-mid {bipv(Pd,k,g)-bipv(Pz,k,g):+.4f}  down-mid vs zone-mid-column {bipv(Pd,k,g)-bipv(Pzc,k,g):+.4f}  "
              f"down spread over width vs zone {bipv(Pdz,k,g)-bipv(Pz,k,g):+.4f} | raw cells: down-mid {bipraw(Pd,k,g)-bipraw(Pz,k,g):+.4f}")
