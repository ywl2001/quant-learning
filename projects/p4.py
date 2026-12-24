# p4.py  配對交易：形成期找關係，交易期才下單
import numpy as np, pandas as pd, statsmodels.api as sm
from statsmodels.tsa.stattools import coint
from tw import adj_close, summary

A, B = "2881", "2882"        # 兩家金控，只是示範，不是推薦
p = np.log(pd.DataFrame({A: adj_close(A, "2016-01-01"), B: adj_close(B, "2016-01-01")}).dropna())
FORM, TRADE, ENTRY = 504, 126, 2.0
SIDE = (0.001425 * 2 + 0.003) / 2     # 單邊平均成本；尚未計入借券費

out = []
for i in range(FORM, len(p) - TRADE, TRADE):
    f, t = p.iloc[i-FORM:i], p.iloc[i-1:i+TRADE]
    pval = coint(f[A], f[B])[1]
    fit = sm.OLS(f[A], sm.add_constant(f[B])).fit()
    a, b = fit.params["const"], fit.params[B]
    if pval > 0.05 or b <= 0:         # 關係不成立，這半年不交易
        out.append(pd.Series(0.0, index=t.index[1:])); continue
    z = (t[A] - a - b * t[B]) / fit.resid.std()
    pos, cur = [], 0
    for v in z:
        if cur == 0 and abs(v) > ENTRY: cur = -np.sign(v)   # 價差太大，賭它縮小
        elif cur != 0 and v * cur >= 0: cur = 0             # 回到 0，出場
        pos.append(cur)
    pos = pd.Series(pos, index=t.index); pos.iloc[-1] = 0   # 期末強制平倉
    gross = 1 + b                                            # 兩腿總部位
    r = np.exp(t.diff()) - 1                                 # 對數價差換回一般報酬
    pnl = pos.shift(1) * (r[A] - b * r[B]) / gross
    out.append((pnl - pos.diff().abs() * SIDE).iloc[1:])

r = pd.concat(out)
print(summary(r) if r.std() > 0 else "所有半年都沒通過共整合檢定，沒有交易")
print("有部位的天數比例", (r != 0).mean())
