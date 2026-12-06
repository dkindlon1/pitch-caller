"""job 5: raw ball-in-play run value by landing height (Single-A; MLB for comparison), one count at a time."""
import numpy as np, pandas as pd, os
from v14.bundle import build as B
from hitter_data.v14_common import CACHE
from hitter_data.guard_2026 import check_rows
d,_=B.load_single_a()
d["zr"]=(d.plate_z-d.zh0)/(d.zh1-d.zh0)*1.9
bins=[-9,-0.5,0,0.63,1.27,1.9,2.3,9]
lab=["<-0.5","-0.5..0","low third","mid third","up third","0..0.4 above",">0.4 above"]
ip=d[(d.y==5)&d.delta_run_exp.notna()&(d.xa.abs()<0.95)].copy()
ip["hb"]=pd.cut(ip.zr,bins,labels=lab)
ip["cnt"]=ip.balls.astype(int).astype(str)+"-"+ip.strikes.astype(int).astype(str)
for c in ["0-0","0-1","1-1","3-2"]:
    x=ip[ip.cnt==c]; g=x.groupby("hb",observed=False)["delta_run_exp"].agg(["mean","size"])
    print("A",c," ".join(f"{i}:{r['mean']:+.3f}({int(r['size'])})" for i,r in g.iterrows()))
ev=ip.groupby("hb",observed=False)["events"].value_counts(normalize=True).unstack().fillna(0)
cols=[c for c in ["single","double","triple","home_run","field_error","field_out","grounded_into_double_play","force_out"] if c in ev]
print(ev[cols].round(3))
# MLB comparison (2023-2025)
cols2=["season","game_date","description","events","stand","balls","strikes","plate_x","plate_z","sz_top","sz_bot","delta_run_exp"]
m=pd.concat([pd.read_parquet(os.path.join(CACHE,f"sc_MLB_{s}.parquet"),columns=cols2) for s in (2023,2024,2025)])
check_rows(m["game_date"],"job5 explore MLB",kind="date")
m=m[(m.description=="hit_into_play")&m.delta_run_exp.notna()&m.plate_z.notna()]
m["zr"]=(m.plate_z-m.sz_bot)/(m.sz_top-m.sz_bot)*1.9; xa=np.where(m.stand=="R",m.plate_x,-m.plate_x)
m=m[np.abs(xa)<0.95]; m["hb"]=pd.cut(m.zr,bins,labels=lab)
m["cnt"]=m.balls.astype(int).astype(str)+"-"+m.strikes.astype(int).astype(str)
for c in ["0-0","1-1"]:
    x=m[m.cnt==c]; g=x.groupby("hb",observed=False)["delta_run_exp"].agg(["mean","size"])
    print("MLB",c," ".join(f"{i}:{r['mean']:+.3f}({int(r['size'])})" for i,r in g.iterrows()))
