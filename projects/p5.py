# p5.py  誠實回測：walk-forward 加上 Deflated Sharpe Ratio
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
