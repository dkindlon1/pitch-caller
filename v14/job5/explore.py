"""job 5 exploration: grid cell counts for the landing-spot grid (not part of the build)."""
import numpy as np, time
from v14.bundle import build as B
t=time.time()
d,_=B.load_single_a()
print("rows",len(d),"secs",round(time.time()-t))
zr=(d["plate_z"]-d["zh0"])/(d["zh1"]-d["zh0"])*1.9
print("zone height (called) mean",float((d["zh1"]-d["zh0"]).mean()), "e_in",float(d.e_in.mean()),"e_away",float(d.e_away.mean()))
xa=d["xa"]
print("share outside x[-2.5,2.5]",float((xa.abs()>2.5).mean()),"below -2.5",float((zr<-2.5).mean()),"above 3.9",float((zr>3.9).mean()))
H=1/6
ix=np.clip(np.floor((xa+2.5)/H),0,29).astype(int); iz=np.clip(np.floor((zr+2.5)/H),0,38).astype(int)
for kn in B.KINDS+("ALL",):
    m=np.ones(len(d),bool) if kn=="ALL" else (d.hs_kind==kn).to_numpy()
    c=np.bincount(ix[m]*39+iz[m],minlength=30*39)
    print(kn,int(m.sum()),"cells zero",int((c==0).sum()),"<30",int((c<30).sum()),"min",int(c.min()))
print("dre notna share",float(d.delta_run_exp.notna().mean()))
print(d.groupby("hs_kind").size())
