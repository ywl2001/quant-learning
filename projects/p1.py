# p1.py  幫一檔股票做體檢
import pandas as pd
from tw import get, adj_close, summary

raw = get("TaiwanStockPrice", "2330", "2015-01-01").set_index("date")["close"]
adj = adj_close("2330", "2015-01-01")
r = adj.pct_change().dropna()

print("沒還原的總報酬", raw.iloc[-1] / raw.iloc[0] - 1)
print("還原後的總報酬", adj.iloc[-1] / adj.iloc[0] - 1)
print(summary(r))

z = (r - r.mean()) / r.std()
print("超過 4 個標準差的天數", (z.abs() > 4).sum())
print("常態分佈下的預期天數", round(len(r) * 6.3e-5, 2))
print("超額峰態", r.kurt())
