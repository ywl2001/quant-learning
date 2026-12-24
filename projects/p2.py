# p2.py  這檔股票有 alpha 嗎？CAPM 迴歸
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
