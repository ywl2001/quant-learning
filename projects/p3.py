# p3.py  月營收成長因子：買年增率最高的 20%
import pandas as pd
from tw import get, adj_close, cost, summary

START = "2016-01-01"
UNIVERSE = ["1101","1216","1301","1303","1326","1402","2002","2207","2301","2303",
            "2308","2317","2327","2330","2345","2357","2379","2382","2395","2412",
            "2454","2603","2609","2912","3008","3034","3045","3711","4904","6505"]
# 警告：這份名單是用「現在」的大型股挑的，本身就有存活者偏誤。

px = pd.DataFrame({s: adj_close(s, START) for s in UNIVERSE}).ffill(limit=5)
yoy = {}
for s in UNIVERSE:
    x = get("TaiwanStockMonthRevenue", s, START).sort_values("date")
    yoy[s] = x.set_index("date")["revenue"].pct_change(12, fill_method=None)
yoy = pd.DataFrame(yoy)
# 陷阱：FinMind 的 date 是次月 1 日，但公司最晚 10 日才公告。
# 所以等到 10 日之後的第 2 個交易日收盤才換倉。

ret = px.pct_change(fill_method=None)
w, old, days, net = None, pd.Series(dtype=float), 0, []
for d in px.index:
    r = 0.0
    if w is not None: r = (w * ret.loc[d].reindex(w.index).fillna(0)).sum()  # 先賺今天
    days = days + 1 if d.day > 10 else 0
    if days == 2:                                                 # 收盤後才換倉
        month = pd.Timestamp(d.year, d.month, 1)
        sig = yoy.loc[month].dropna() if month in yoy.index else pd.Series(dtype=float)
        if len(sig) >= 10:
            top = sig.nlargest(max(1, len(sig) // 5)).index
            w = pd.Series(1 / len(top), index=top)
            r -= cost(w, old); old = w
    net.append(r)

net = pd.Series(net, index=px.index)
live = net.ne(0).idxmax()
print(pd.DataFrame({"策略（扣成本）": summary(net[live:]),
                    "同名單等權": summary(ret.mean(axis=1)[live:])}))
