"""job 5: is chase_down's positive in-play adjustment robust? Same math as build.task_b5b6, with variations."""
import numpy as np
from v14.bundle import build as B
d,_=B.load_single_a(); geo=B.zone_geometry(d); miss,_n=B.load_miss()
cell=B.grid_cells(d); K=len(B.KINDS); G=len(B.CGROUPS)
ki=d.hs_kind.map({k:i for i,k in enumerate(B.KINDS)}).to_numpy(); gi=d.cg.map({g:i for i,g in enumerate(B.CGROUPS)}).to_numpy()
y=d.y.to_numpy(); dre=d.delta_run_exp.fillna(0).to_numpy(); flat=(ki*G+gi)*B.NCELL+cell; ip=y==5; season=d.season.to_numpy()
def adj(w, kn, Pc, Pz, pull=True):
    C=np.bincount(flat*6+y,weights=w,minlength=K*G*B.NCELL*6).reshape(K,G,B.NCELL,6)
    S=np.bincount(flat[ip],weights=dre[ip]*w[ip],minlength=K*G*B.NCELL).reshape(K,G,B.NCELL); N=np.bincount(flat[ip],weights=w[ip],minlength=K*G*B.NCELL).reshape(K,G,B.NCELL)
    if pull: R=pulled_rates_split(C); V,_=B.pulled_means(S,N,float(dre[ip].mean()))
    else:
        n=C.sum(-1,keepdims=True); R=np.where(n>0,C/np.maximum(n,1e-300),0); V=np.where(N>0,S/np.maximum(N,1e-300),0)
    nk=np.bincount(ki*G+gi,weights=w,minlength=K*G).reshape(K,G); k=B.KINDS.index(kn); num=den=0
    for g in range(G):
        wc=Pc*R[k,g,:,5]; wz=Pz*R[k,g,:,5]; vc=(wc*V[k,g]).sum()/wc.sum(); vz=(wz*V[k,g]).sum()/wz.sum()
        wt=nk[k,g]*(Pc@R[k,g])[5]; num+=wt*(vc-vz); den+=wt
    return num/den
C_full=np.bincount(flat*6+y,minlength=K*G*B.NCELL*6).astype(float).reshape(K,G,B.NCELL,6).sum((0,1)); R0_full=C_full/C_full.sum(-1,keepdims=True)
def pulled_rates_split(C):            # a single season can leave an edge cell empty: the all-kinds level comes from every season
    C1=C.sum(1); R1=(C1+B.PRO_PSEUDO*R0_full[None])/(C1.sum(-1,keepdims=True)+B.PRO_PSEUDO)
    return (C+B.PRO_PSEUDO*R1[:,None])/(C.sum(-1,keepdims=True)+B.PRO_PSEUDO)
one=np.ones(len(d)); xc=(geo["e_away"]-geo["e_in"])/2
for kn,mk in [("Fastball","FB"),("Curveball","CB"),("Slider","SL"),("Change-Up","CH")]:
    sx,sz=miss[mk][0],miss[mk][1]
    Pz=np.mean([B.cell_probs(a,sx,sz) for a in geo["zone_aims"]],0)
    Pz_notop=np.mean([B.cell_probs(a,sx,sz) for a in geo["zone_aims"] if a[1]<1.5],0)
    Pd=B.cell_probs([0,-0.5],sx,sz); Pdw=np.mean([B.cell_probs([a[0],-0.5],sx,sz) for a in geo["zone_aims"]],0)
    line=[f"build {adj(one,kn,Pd,Pz):+.4f}", f"no pull {adj(one,kn,Pd,Pz,False):+.4f}",
          "seasons "+" ".join(f"{s}:{adj((season==s).astype(float),kn,Pd,Pz):+.4f}" for s in B.PRO_SEASONS),
          f"down spread over width {adj(one,kn,Pdw,Pz):+.4f}", f"zone without top row {adj(one,kn,Pd,Pz_notop):+.4f}",
          f"both {adj(one,kn,Pdw,Pz_notop):+.4f}"]
    print(kn[:5]," | ".join(line))
