# tw.py  共用工具：下載台股資料、還原股價、算成本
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
