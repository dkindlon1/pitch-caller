import os
import numpy as np, pandas as pd
from hitter_data.v14_common import CACHE
cols=["season","description","stand","plate_x","plate_z","sz_top","sz_bot"]
for lvl in ("A","MLB"):
    d=pd.concat([pd.read_parquet(os.path.join(CACHE,f"sc_{lvl}_{s}.parquet"),columns=cols) for s in range(2021,2026)])
    d=d[d.plate_x.notna()&d.plate_z.notna()&d.sz_top.notna()&d.stand.isin(["L","R"])&d.description.isin(["ball","blocked_ball","called_strike"])]
    cs=(d.description=="called_strike").to_numpy()
    x=np.abs(d.plate_x.to_numpy()); z=d.plate_z.to_numpy(); top=d.sz_top.to_numpy(); bot=d.sz_bot.to_numpy()
    inx=x<=0.5
    print("=====",lvl)
    for name,off in (("above sz_top",z-top),("below sz_bot",bot-z)):
        print(name, "(ft beyond; called share of takes, centre third of plate width)")
        for lo in np.arange(-0.3,0.61,0.05):
            m=inx&(off>lo)&(off<=lo+0.05)
            print(f"  {lo:+.2f} {m.sum():7d} {cs[m].mean():.3f}")
