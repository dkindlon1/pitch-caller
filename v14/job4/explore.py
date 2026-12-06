import os, sys
import numpy as np, pandas as pd
from hitter_data.v14_common import CACHE
cols=["season","description","stand","p_throws","balls","strikes","plate_x","plate_z","sz_top","sz_bot","pitch_type"]
for lvl in ("A","MLB"):
    d=pd.concat([pd.read_parquet(os.path.join(CACHE,f"sc_{lvl}_{s}.parquet"),columns=cols) for s in range(2021,2026)])
    print("=====",lvl,len(d))
    print(d["description"].value_counts().to_string())
    d=d[d.plate_x.notna()&d.plate_z.notna()&d.sz_top.notna()&d.stand.isin(["L","R"])]
    xa=np.where(d.stand=="R",d.plate_x,-d.plate_x)
    z=d.plate_z.to_numpy(); inz=(z>=d.sz_bot-0.121)&(z<=d.sz_top+0.121)
    taken=d.description.isin(["ball","blocked_ball","called_strike"])
    cs=d.description=="called_strike"
    bins=np.arange(-1.6,1.61,0.1)
    b=np.digitize(xa,bins)
    t=pd.DataFrame({"b":b,"taken":taken,"cs":cs,"inz":inz,"hbp":d.description=="hit_by_pitch","stand":d.stand.values,"season":d.season.values})
    t=t[t.inz]
    g=t[t.taken].groupby("b")["cs"].mean()
    n=t.groupby("b").size(); h=t.groupby("b")["hbp"].mean()
    print("x_away bin (lower edge, ft) | pitches at zone height | called-strike share of takes | hbp rate")
    for k in g.index:
        if 1<=k<len(bins): print(f"{bins[k-1]:+.1f} {n.get(k,0):8d} {g[k]:.3f} {h.get(k,0):.4f}")
    # per season called strike share for 0.83..0.93 and 0.93..1.03
    for lo,hi in ((0.83,0.93),(0.93,1.03),(1.03,1.23),(1.23,1.83)):
        m=(xa>lo)&(xa<=hi)&inz&taken
        print(f"away {lo}-{hi}: called share of takes by season",pd.Series(cs[m].values,index=d.season[m].values).groupby(level=0).mean().round(3).to_dict(), "pitches", int(m.sum()))
