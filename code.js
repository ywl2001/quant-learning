// 專案程式碼。每一段都可以單獨存成 .py 檔執行；p1 到 p5 會 import 第一段的 tw.py。
const CODE = {
tw: String.raw`# tw.py  共用工具：下載台股資料、還原股價、算成本
# pip install requests pandas numpy scipy statsmodels
import numpy as np, pandas as pd, requests

TOKEN = ""   # FinMind 註冊後取得；留空也能用，但每小時次數較少
URL = "https://api.finmindtrade.com/api/v4/data"

def get(dataset, data_id, start, end=None):
    params = {"dataset": dataset, "data_id": data_id, "start_date": start}
    if end: params["end_date"] = end
    headers = {"Authorization": f"Bearer {TOKEN}"} if TOKEN else {}
    r = requests.get(URL, params=params, headers=headers, timeout=30)
    r.raise_for_status()
    df = pd.DataFrame(r.json()["data"])
    if df.empty: raise ValueError(f"{dataset} {data_id} 沒有資料")
    df["date"] = pd.to_datetime(df["date"])
    return df

def adj_close(stock_id, start):
    """自己做還原股價：把每次除權息造成的跳空，乘回更早的價格。"""
    px = get("TaiwanStockPrice", stock_id, start).set_index("date")["close"].astype(float)
    px = px[px > 0]                      # 當天沒有成交價時會是 0
    try:
        ex = get("TaiwanStockDividendResult", stock_id, start)
    except ValueError:
        return px                        # 這段期間沒有除權息
    for _, e in ex.iterrows():
        px[px.index < e["date"]] *= e["after_price"] / e["before_price"]
    return px

FEE, TAX = 0.001425, 0.003               # 牌告手續費；一般股票賣出證交稅

def cost(w_new, w_old, discount=1.0):
    """換倉成本占資產的比例。買賣都有手續費，只有賣出要繳稅。"""
    d = w_new.sub(w_old, fill_value=0)
    buy, sell = d.clip(lower=0).sum(), -d.clip(upper=0).sum()
    return buy * FEE * discount + sell * (FEE * discount + TAX)

def summary(r, periods=252):
    r = r.dropna(); wealth = (1 + r).cumprod()
    return pd.Series({
        "年化報酬": wealth.iloc[-1] ** (periods / len(r)) - 1,
        "年化波動": r.std() * periods ** 0.5,
        "Sharpe": r.mean() / r.std() * periods ** 0.5,
        "最大回撤": (wealth / wealth.cummax().clip(lower=1) - 1).min()})
`,
p1: String.raw`# p1.py  幫一檔股票做體檢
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
`,
p2: String.raw`# p2.py  這檔股票有 alpha 嗎？CAPM 迴歸
import pandas as pd, statsmodels.api as sm
from tw import get, adj_close

START = "2015-01-01"
mkt = get("TaiwanStockTotalReturnIndex", "TAIEX", START).set_index("date")["price"].astype(float)
df = pd.DataFrame({"stock": adj_close("2330", START), "mkt": mkt}).dropna()
m = df.resample("ME").last().pct_change().dropna()   # 月報酬

RF = 0.01 / 12     # 簡化：假設年利率 1%。正式研究請換成實際定存或票券利率
fit = sm.OLS(m["stock"] - RF, sm.add_constant(m["mkt"] - RF)).fit(
    cov_type="HAC", cov_kwds={"maxlags": 6})          # Newey-West 標準誤
print(fit.summary().tables[1])
print("alpha 的 t 值", fit.tvalues["const"], " 樣本月數", len(m))
`,
p3: String.raw`# p3.py  月營收成長因子：買年增率最高的 20%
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
`,
p4: String.raw`# p4.py  配對交易：形成期找關係，交易期才下單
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
`,
p5: String.raw`# p5.py  誠實回測：walk-forward 加上 Deflated Sharpe Ratio
import numpy as np, pandas as pd
from scipy.stats import norm, skew, kurtosis
from tw import adj_close, summary

STOCKS = ["1216","1301","2002","2308","2317","2330","2382","2412","2454","2603"]
px = pd.DataFrame({s: adj_close(s, "2012-01-01") for s in STOCKS}).dropna()
ret = px.pct_change()

def momentum(lookback, k=3, hold=20, one_side=0.0029):
    """每 hold 天買進過去 lookback 天漲最多的 k 檔；單邊平均成本約 0.29%。"""
    score = px.pct_change(lookback)
    w = (score.rank(axis=1, ascending=False) <= k).astype(float).div(k)
    w = w.where(score.notna().all(axis=1), 0).iloc[::hold].reindex(px.index).ffill().fillna(0)
    turnover = w.diff().abs().sum(axis=1)
    return (w.shift(1) * ret).sum(axis=1) - turnover * one_side

grid = [20, 40, 60, 90, 120, 180, 240]
bench = ret.mean(axis=1)                      # 同名單等權；扣掉它，才不會把大盤上漲當成本事
R = pd.DataFrame({g: momentum(g) - bench for g in grid}).iloc[max(grid) + 1:]
sr = R.mean() / R.std()                       # 日 Sharpe，不年化

def deflated_sharpe(r, all_sr):
    n, T, g = len(all_sr), len(r), 0.5772156649
    sr0 = np.std(all_sr, ddof=1) * ((1-g) * norm.ppf(1 - 1/n) + g * norm.ppf(1 - 1/(n*np.e)))
    s = r.mean() / r.std()
    return norm.cdf((s - sr0) * np.sqrt(T - 1) /
                    np.sqrt(1 - skew(r) * s + (kurtosis(r, fisher=False) - 1) / 4 * s**2))

best = sr.idxmax()
print("事後挑的最佳參數（超額報酬）", best); print(summary(R[best]))
print("Deflated Sharpe（真實 Sharpe 大於運氣門檻的機率）", deflated_sharpe(R[best], sr))

# walk-forward：每年只用過去三年挑參數，套用到下一年
wf = []
for y in sorted(set(R.index.year))[3:]:
    past = R[(R.index.year >= y - 3) & (R.index.year < y)]
    pick = (past.mean() / past.std()).idxmax()
    wf.append(R.loc[R.index.year == y, pick])
print("walk-forward 結果"); print(summary(pd.concat(wf)))
`
};
